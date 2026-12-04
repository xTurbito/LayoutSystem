using System.Net;
using System.Text.Json;
using apilayout.Application.DTOs.Agente;
using apilayout.Domain.Enums;
using apilayout.Infrastructure.Options;
using apilayout.Infrastructure.Services;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace apilayout.Tests.Agente;

public class AgentConfigClientTests
{
    private const string ApiKey = "test-key-0123456789";

    private static readonly AgentOptions Configured = new()
    {
        BaseUrl = "http://agente.test:8000",
        ApiKey = ApiKey,
        TimeoutSeconds = 5,
        ChatTimeoutSeconds = 5,
    };

    private static (AgentConfigClient Client, FakeAuditLog Audit) Build(
        HttpMessageHandler handler, AgentOptions? options = null, FakeCurrentUser? user = null, FakeAuditLog? audit = null)
    {
        audit ??= new FakeAuditLog();
        var client = new AgentConfigClient(
            new HttpClient(handler),
            Options.Create(options ?? Configured),
            user ?? new FakeCurrentUser(),
            audit,
            NullLogger<AgentConfigClient>.Instance);
        return (client, audit);
    }

    private static JsonElement Json(string raw) => JsonDocument.Parse(raw).RootElement.Clone();

    private static string Codigo(AgentResponse r) =>
        JsonDocument.Parse(r.Body).RootElement.GetProperty("codigo").GetString()!;

    [Fact]
    public async Task Forwards_key_and_author_headers_to_the_contract_route()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"ultima_version":1,"secciones":{}}""");
        var (client, _) = Build(handler);

        var r = await client.GetBorradorAsync();

        Assert.Equal(200, r.StatusCode);
        Assert.Equal("""{"ultima_version":1,"secciones":{}}""", r.Body);
        var sent = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Get, sent.Method);
        Assert.Equal("http://agente.test:8000/panel/config/borrador", sent.Uri.ToString());
        Assert.Equal($"Bearer {ApiKey}", sent.Headers["Authorization"]);
        Assert.Equal("11111111-2222-3333-4444-555555555555", sent.Headers["X-Panel-User"]);
        Assert.Equal("Ana%20Pe%C3%B1a", sent.Headers["X-Panel-User-Name"]);
    }

    [Fact]
    public async Task Agent_rejections_pass_through_with_their_status_and_body()
    {
        const string rechazo = """{"codigo":"BORRADOR_DESACTUALIZADO","mensaje":"Alguien mas guardo."}""";
        var handler = FakeAgentHandler.Returning(HttpStatusCode.Conflict, rechazo);
        var (client, audit) = Build(handler);

        var r = await client.GuardarBorradorAsync("agente", Json("""{"contenido":{},"revision_base":1}"""));

        Assert.Equal(409, r.StatusCode);
        Assert.Equal(rechazo, r.Body);
        Assert.Empty(audit.Entries);
    }

    [Fact]
    public async Task Saving_a_draft_sends_the_body_as_is_and_audits_it()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"revision":2}""");
        var (client, audit) = Build(handler);

        await client.GuardarBorradorAsync("agente", Json("""{"contenido":{"nombre_asistente":"Jisa"},"revision_base":1}"""));

        var sent = Assert.Single(handler.Requests);
        Assert.Equal(HttpMethod.Put, sent.Method);
        Assert.Equal("/panel/config/borrador/agente", sent.Uri.AbsolutePath);
        Assert.Equal("""{"contenido":{"nombre_asistente":"Jisa"},"revision_base":1}""", sent.Body);
        var entry = Assert.Single(audit.Entries);
        Assert.Equal(AuditAction.Edit, entry.Action);
        Assert.Equal("ana@correo.com", entry.UserEmail);
        Assert.Equal("AgenteBorrador", entry.EntityName);
        Assert.Equal("agente", entry.EntityId);
    }

    [Fact]
    public async Task Publishing_audits_the_section_and_the_note()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"numero":2}""");
        var (client, audit) = Build(handler);

        await client.PublicarAsync("agente", Json("""{"revision":3,"nota":"Horario \"diciembre\""}"""));

        Assert.Equal("/panel/config/secciones/agente/publicar", handler.Requests.Single().Uri.AbsolutePath);
        var entry = Assert.Single(audit.Entries);
        Assert.Equal(AuditAction.Publish, entry.Action);
        Assert.Equal("agente", entry.EntityId);
        var details = JsonDocument.Parse(entry.Details!).RootElement;
        Assert.Equal("Horario \"diciembre\"", details.GetProperty("nota").GetString());
    }

    [Fact]
    public async Task Reverting_audits_the_target_version()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"numero":5}""");
        var (client, audit) = Build(handler);

        await client.RevertirAsync(2, Json("""{"version_base":4}"""));

        Assert.Equal("/panel/config/versiones/2/revertir", handler.Requests.Single().Uri.AbsolutePath);
        var entry = Assert.Single(audit.Entries);
        Assert.Equal(AuditAction.Revert, entry.Action);
        Assert.Equal("2", entry.EntityId);
    }

    [Theory]
    [InlineData("../secciones")]
    [InlineData("Agente")]
    [InlineData("a/b")]
    [InlineData("")]
    public async Task Invalid_section_names_never_reach_the_agent(string seccion)
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, "{}");
        var (client, _) = Build(handler);

        var r = await client.GuardarBorradorAsync(seccion, Json("{}"));

        Assert.Equal(422, r.StatusCode);
        Assert.Equal("PETICION_INVALIDA", Codigo(r));
        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task Without_configuration_answers_503_and_does_not_call()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, "{}");
        var (client, _) = Build(handler, new AgentOptions { BaseUrl = "http://agente.test:8000", ApiKey = "" });

        var r = await client.GetSeccionesAsync();

        Assert.Equal(503, r.StatusCode);
        Assert.Equal("AGENTE_NO_CONFIGURADO", Codigo(r));
        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task Reads_are_retried_once_when_the_agent_is_unreachable()
    {
        var handler = FakeAgentHandler.Throwing(new HttpRequestException("refused"));
        var (client, _) = Build(handler);

        var r = await client.GetVersionesAsync();

        Assert.Equal(2, handler.Requests.Count);
        Assert.Equal(503, r.StatusCode);
        Assert.Equal("AGENTE_NO_DISPONIBLE", Codigo(r));
    }

    [Fact]
    public async Task Publish_revert_and_chat_are_never_retried()
    {
        var handler = FakeAgentHandler.Throwing(new HttpRequestException("refused"));
        var (client, audit) = Build(handler);

        await client.PublicarAsync("agente", Json("""{"revision":1}"""));
        await client.RevertirAsync(1, Json("""{"version_base":2}"""));
        await client.ChatAsync(new ChatPruebaRequest("s1", "Hola", null));
        await client.GuardarBorradorAsync("agente", Json("""{"contenido":{},"revision_base":1}"""));

        Assert.Equal(4, handler.Requests.Count);
        Assert.Empty(audit.Entries);
    }

    [Fact]
    public async Task A_hung_agent_ends_in_504_instead_of_hanging_the_panel()
    {
        var handler = new HangingHandler();
        var (client, _) = Build(handler, new AgentOptions
        {
            BaseUrl = "http://agente.test:8000", ApiKey = ApiKey, TimeoutSeconds = 1, ChatTimeoutSeconds = 1,
        });

        var r = await client.PublicarAsync("agente", Json("""{"revision":1}"""));

        Assert.Equal(1, handler.Calls);
        Assert.Equal(504, r.StatusCode);
        Assert.Equal("AGENTE_SIN_RESPUESTA", Codigo(r));
    }

    [Fact]
    public async Task Chat_sessions_are_scoped_to_the_panel_user()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"respuesta":"Hola"}""");
        var (client, _) = Build(handler);

        await client.ChatAsync(new ChatPruebaRequest("prueba-1", "Hola", ["agente"]));
        await client.ReiniciarChatAsync("prueba-1");

        var chat = JsonDocument.Parse(handler.Requests[0].Body!).RootElement;
        Assert.Equal("11111111222233334444555555555555-prueba-1", chat.GetProperty("session_id").GetString());
        Assert.Equal("Hola", chat.GetProperty("mensaje").GetString());
        Assert.Equal("agente", chat.GetProperty("borradores")[0].GetString());
        Assert.Equal(
            "/panel/config/chat/11111111222233334444555555555555-prueba-1/reiniciar",
            handler.Requests[1].Uri.AbsolutePath);
    }

    [Fact]
    public async Task Chat_rejects_session_ids_that_could_escape_the_route()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, "{}");
        var (client, _) = Build(handler);

        var r = await client.ReiniciarChatAsync("../../borrador");

        Assert.Equal(422, r.StatusCode);
        Assert.Empty(handler.Requests);
    }

    [Theory]
    [InlineData("../x")]
    [InlineData("a b")]
    [InlineData("")]
    public async Task Chat_with_unsafe_session_ids_never_reaches_the_agent(string sessionId)
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, "{}");
        var (client, _) = Build(handler);

        var r = await client.ChatAsync(new ChatPruebaRequest(sessionId, "Hola", null));

        Assert.Equal(422, r.StatusCode);
        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task Author_name_cannot_inject_headers()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, "{}");
        var (client, _) = Build(handler, user: new FakeCurrentUser { Name = "A\r\nX-Evil: 1" });

        await client.GetBorradorAsync();

        var sent = Assert.Single(handler.Requests);
        Assert.Equal("A%0D%0AX-Evil%3A%201", sent.Headers["X-Panel-User-Name"]);
        Assert.False(sent.Headers.ContainsKey("X-Evil"));
    }

    [Theory]
    [InlineData(HttpStatusCode.Unauthorized)]
    [InlineData(HttpStatusCode.Forbidden)]
    public async Task A_rejected_agent_key_is_not_reported_as_an_expired_panel_session(HttpStatusCode status)
    {
        // A 401 from the proxy would make the front refresh/log out the user; the problem is the agent key.
        var handler = FakeAgentHandler.Returning(status, """{"codigo":"NO_AUTORIZADO","mensaje":"x"}""");
        var (client, _) = Build(handler);

        var r = await client.GetSeccionesAsync();

        Assert.Equal(502, r.StatusCode);
        Assert.Equal("AGENTE_NO_AUTORIZADO", Codigo(r));
    }

    [Fact]
    public async Task An_audit_failure_does_not_hide_a_successful_publish()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"numero":2}""");
        var (client, _) = Build(handler, audit: new FakeAuditLog { Fail = true });

        var r = await client.PublicarAsync("agente", Json("""{"revision":1}"""));

        Assert.Equal(200, r.StatusCode);
        Assert.Equal("""{"numero":2}""", r.Body);
    }

    [Fact]
    public async Task A_read_cancelled_by_the_caller_is_not_retried()
    {
        var handler = new HangingHandler();
        var (client, _) = Build(handler);
        using var cts = new CancellationTokenSource(TimeSpan.FromMilliseconds(100));

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => client.GetBorradorAsync(cts.Token));

        Assert.Equal(1, handler.Calls);
    }

    [Fact]
    public async Task Preview_forwards_only_known_query_parameters()
    {
        var handler = FakeAgentHandler.Returning(HttpStatusCode.OK, """{"texto":"..."}""");
        var (client, _) = Build(handler);

        await client.VistaPreviaAsync(new VistaPreviaQuery("borrador", null, ["agente", "faq"]));
        await client.VistaPreviaAsync(new VistaPreviaQuery(null, 3, null));

        Assert.Equal("?fuente=borrador&borradores=agente,faq", handler.Requests[0].Uri.Query);
        Assert.Equal("?version=3", handler.Requests[1].Uri.Query);
    }
}
