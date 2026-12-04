using System.Text;
using System.Text.Json;
using System.Text.RegularExpressions;
using apilayout.Application.DTOs.Agente;
using apilayout.Application.Interfaces;
using apilayout.Domain.Enums;
using apilayout.Infrastructure.Options;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace apilayout.Infrastructure.Services;

/// <summary>
/// Proxy tipado del contrato <c>/panel/config</c>. Reglas:
/// <list type="bullet">
/// <item>La clave del agente solo sale de aquí (header Bearer); nunca llega al navegador.</item>
/// <item>Los segmentos de ruta se validan antes de llamar: nada del cliente cambia la ruta destino.</item>
/// <item>Solo los GET se reintentan (una vez). Guardar, publicar, revertir y chat nunca: no son idempotentes.</item>
/// <item>Si el agente no responde, el proxy contesta con su propio <c>codigo</c> (503/504), no con un 500.</item>
/// </list>
/// </summary>
public sealed partial class AgentConfigClient(
    HttpClient http,
    IOptions<AgentOptions> options,
    ICurrentUserContext currentUser,
    IAuditLogService auditLog,
    ILogger<AgentConfigClient> logger) : IAgentConfigClient
{
    private const string RutaBase = "panel/config/";
    private const string EntidadBorrador = "AgenteBorrador";
    private const string EntidadVersion = "AgenteVersion";

    private readonly AgentOptions _options = options.Value;

    [GeneratedRegex("^[a-z0-9_]{1,64}$")]
    private static partial Regex SeccionValida();

    [GeneratedRegex("^[A-Za-z0-9_-]{1,64}$")]
    private static partial Regex SesionValida();

    public Task<AgentResponse> GetSeccionesAsync(CancellationToken ct = default) =>
        LeerAsync("secciones", ct);

    public Task<AgentResponse> GetBorradorAsync(CancellationToken ct = default) =>
        LeerAsync("borrador", ct);

    public Task<AgentResponse> GuardarBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default) =>
        EscribirSeccionAsync(HttpMethod.Put, seccion, $"borrador/{seccion}", body, AuditAction.Edit, "guardar", ct);

    public Task<AgentResponse> DescartarBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default) =>
        EscribirSeccionAsync(HttpMethod.Post, seccion, $"borrador/{seccion}/descartar", body, AuditAction.Edit, "descartar", ct);

    public Task<AgentResponse> RebaseBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default) =>
        EscribirSeccionAsync(HttpMethod.Post, seccion, $"borrador/{seccion}/rebase", body, AuditAction.Edit, "rebase", ct);

    public Task<AgentResponse> PublicarAsync(string seccion, JsonElement body, CancellationToken ct = default) =>
        EscribirSeccionAsync(HttpMethod.Post, seccion, $"secciones/{seccion}/publicar", body, AuditAction.Publish, "publicar", ct);

    public Task<AgentResponse> GetVersionesAsync(CancellationToken ct = default) =>
        LeerAsync("versiones", ct);

    public Task<AgentResponse> GetVersionAsync(int numero, CancellationToken ct = default) =>
        numero < 1 ? Task.FromResult(PeticionInvalida("El número de versión no es válido.")) : LeerAsync($"versiones/{numero}", ct);

    public async Task<AgentResponse> RevertirAsync(int numero, JsonElement body, CancellationToken ct = default)
    {
        if (numero < 1)
            return PeticionInvalida("El número de versión no es válido.");

        var respuesta = await EnviarAsync(HttpMethod.Post, $"versiones/{numero}/revertir", Contenido(body), Timeout, ct);
        await AuditarSiExitoAsync(respuesta, AuditAction.Revert, EntidadVersion, numero.ToString(), "revertir", body, ct);
        return respuesta;
    }

    public Task<AgentResponse> VistaPreviaAsync(VistaPreviaQuery query, CancellationToken ct = default)
    {
        var partes = new List<string>();
        if (query.Fuente is not null)
        {
            if (query.Fuente is not ("borrador" or "publicada"))
                return Task.FromResult(PeticionInvalida("La fuente debe ser 'borrador' o 'publicada'."));
            partes.Add($"fuente={query.Fuente}");
        }
        if (query.Version is { } version)
        {
            if (version < 1)
                return Task.FromResult(PeticionInvalida("El número de versión no es válido."));
            partes.Add($"version={version}");
        }
        if (query.Borradores is { Count: > 0 } borradores)
        {
            if (!borradores.All(s => SeccionValida().IsMatch(s)))
                return Task.FromResult(PeticionInvalida("Alguna sección no es válida."));
            partes.Add($"borradores={string.Join(',', borradores)}");
        }

        var ruta = partes.Count == 0 ? "vista-previa" : $"vista-previa?{string.Join('&', partes)}";
        return LeerAsync(ruta, ct);
    }

    public async Task<AgentResponse> ChatAsync(ChatPruebaRequest request, CancellationToken ct = default)
    {
        if (SesionDelUsuario(request.SessionId) is not { } sesion)
            return PeticionInvalida("El id de la conversación no es válido.");
        if (request.Borradores is { } secciones && !secciones.All(s => SeccionValida().IsMatch(s)))
            return PeticionInvalida("Alguna sección no es válida.");

        var cuerpo = JsonSerializer.Serialize(new
        {
            session_id = sesion,
            mensaje = request.Mensaje,
            borradores = request.Borradores,
        });
        return await EnviarAsync(HttpMethod.Post, "chat", cuerpo, ChatTimeout, ct);
    }

    public async Task<AgentResponse> ReiniciarChatAsync(string sessionId, CancellationToken ct = default)
    {
        if (SesionDelUsuario(sessionId) is not { } sesion)
            return PeticionInvalida("El id de la conversación no es válido.");

        return await EnviarAsync(HttpMethod.Post, $"chat/{sesion}/reiniciar", null, Timeout, ct);
    }

    private TimeSpan Timeout => TimeSpan.FromSeconds(_options.TimeoutSeconds);

    private TimeSpan ChatTimeout => TimeSpan.FromSeconds(_options.ChatTimeoutSeconds);

    /// <summary>
    /// Amarra la conversación al usuario del panel: dos personas con el mismo id del front no comparten
    /// hilo, y nadie puede reiniciar la sesión de otro.
    /// </summary>
    private string? SesionDelUsuario(string sessionId) =>
        currentUser.UserId is { } userId && SesionValida().IsMatch(sessionId ?? string.Empty)
            ? $"{userId:N}-{sessionId}"
            : null;

    private async Task<AgentResponse> EscribirSeccionAsync(
        HttpMethod method, string seccion, string ruta, JsonElement body, AuditAction accion, string detalle,
        CancellationToken ct)
    {
        if (!SeccionValida().IsMatch(seccion ?? string.Empty))
            return PeticionInvalida("La sección no es válida.");

        var respuesta = await EnviarAsync(method, ruta, Contenido(body), Timeout, ct);
        var entidad = accion == AuditAction.Publish ? EntidadVersion : EntidadBorrador;
        await AuditarSiExitoAsync(respuesta, accion, entidad, seccion!, detalle, body, ct);
        return respuesta;
    }

    private async Task<AgentResponse> LeerAsync(string ruta, CancellationToken ct)
    {
        var intento = await IntentarAsync(HttpMethod.Get, ruta, null, Timeout, ct);
        // Un GET es seguro de repetir; solo se repite cuando el agente no contestó.
        return intento.Contesto
            ? intento.Respuesta
            : (await IntentarAsync(HttpMethod.Get, ruta, null, Timeout, ct)).Respuesta;
    }

    private async Task<AgentResponse> EnviarAsync(
        HttpMethod method, string ruta, string? cuerpo, TimeSpan timeout, CancellationToken ct) =>
        (await IntentarAsync(method, ruta, cuerpo, timeout, ct)).Respuesta;

    /// <summary>Una sola llamada. <c>Contesto</c> es falso si el agente no respondió (red o timeout).</summary>
    private async Task<(AgentResponse Respuesta, bool Contesto)> IntentarAsync(
        HttpMethod method, string ruta, string? cuerpo, TimeSpan timeout, CancellationToken ct)
    {
        if (!_options.Configurado)
            return (Rechazo(503, "AGENTE_NO_CONFIGURADO", "El módulo Agente no está configurado."), true);

        using var limite = CancellationTokenSource.CreateLinkedTokenSource(ct);
        limite.CancelAfter(timeout);
        try
        {
            using var request = CrearRequest(method, ruta, cuerpo);
            using var response = await http.SendAsync(request, limite.Token);
            var contenido = await response.Content.ReadAsStringAsync(limite.Token);
            var status = (int)response.StatusCode;
            if (status is 401 or 403)
            {
                // Es la clave del agente, no la sesión del panel: un 401 aquí haría que el front
                // refresque o cierre la sesión del usuario.
                logger.LogError("El agente rechazó la clave del panel ({Status}): revisa Agent:ApiKey", status);
                return (Rechazo(502, "AGENTE_NO_AUTORIZADO",
                    "El agente rechazó la clave del panel. Avisa al administrador."), true);
            }
            return (new AgentResponse(status, contenido), true);
        }
        catch (OperationCanceledException) when (!ct.IsCancellationRequested)
        {
            logger.LogWarning("Agente sin respuesta en {Timeout}s: {Method} {Ruta}", timeout.TotalSeconds, method, ruta);
            return (Rechazo(504, "AGENTE_SIN_RESPUESTA",
                "El agente tardó demasiado en responder. Revisa el historial antes de volver a intentar."), false);
        }
        catch (HttpRequestException ex)
        {
            logger.LogWarning(ex, "No se pudo conectar con el agente: {Method} {Ruta}", method, ruta);
            return (Rechazo(503, "AGENTE_NO_DISPONIBLE", "No se pudo conectar con el agente."), false);
        }
    }

    private HttpRequestMessage CrearRequest(HttpMethod method, string ruta, string? cuerpo)
    {
        var baseUri = new Uri(_options.BaseUrl.TrimEnd('/') + "/");
        var request = new HttpRequestMessage(method, new Uri(baseUri, RutaBase + ruta));
        request.Headers.TryAddWithoutValidation("Authorization", $"Bearer {_options.ApiKey}");

        if (currentUser.UserId is { } userId)
            request.Headers.TryAddWithoutValidation("X-Panel-User", userId.ToString());
        // Los headers HTTP no aceptan acentos crudos: el contrato pide percent-encoding UTF-8.
        if ((currentUser.Name ?? currentUser.Email) is { Length: > 0 } nombre)
            request.Headers.TryAddWithoutValidation("X-Panel-User-Name", Uri.EscapeDataString(nombre));

        if (cuerpo is not null)
            request.Content = new StringContent(cuerpo, Encoding.UTF8, "application/json");
        return request;
    }

    private async Task AuditarSiExitoAsync(
        AgentResponse respuesta, AuditAction accion, string entidad, string entidadId, string detalle,
        JsonElement body, CancellationToken ct)
    {
        if (respuesta.StatusCode is < 200 or > 299)
            return;

        string? nota = body.ValueKind == JsonValueKind.Object
                       && body.TryGetProperty("nota", out var n) && n.ValueKind == JsonValueKind.String
            ? n.GetString()
            : null;

        // El cambio ya ocurrió en el agente: la auditoría no debe convertirlo en un 500 ni perderse si el
        // cliente se desconecta. Por eso va sin el token del request y sus errores solo se registran.
        try
        {
            await auditLog.LogAsync(new AuditLogEntry(
                accion,
                currentUser.Email ?? "unknown",
                currentUser.UserId,
                EntityName: entidad,
                EntityId: entidadId,
                Details: JsonSerializer.Serialize(new { accion = detalle, nota }),
                IpAddress: currentUser.IpAddress), CancellationToken.None);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "No se pudo auditar {Accion} de {Entidad} {Id}", detalle, entidad, entidadId);
        }
    }

    private static string Contenido(JsonElement body) => body.GetRawText();

    private static AgentResponse PeticionInvalida(string mensaje) => Rechazo(422, "PETICION_INVALIDA", mensaje);

    private static AgentResponse Rechazo(int status, string codigo, string mensaje) =>
        new(status, JsonSerializer.Serialize(new { codigo, mensaje }));
}
