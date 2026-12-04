using System.Net;
using apilayout.Application.Interfaces;

namespace apilayout.Tests.Agente;

/// <summary>Captured outgoing request (the body is read eagerly because the request is disposed).</summary>
public sealed record SentRequest(HttpMethod Method, Uri Uri, IReadOnlyDictionary<string, string> Headers, string? Body);

/// <summary>HttpMessageHandler that records every request and answers with a scripted response or exception.</summary>
public sealed class FakeAgentHandler(Func<int, HttpResponseMessage> respond) : HttpMessageHandler
{
    public List<SentRequest> Requests { get; } = [];

    public static FakeAgentHandler Returning(HttpStatusCode status, string json) =>
        new(_ => new HttpResponseMessage(status) { Content = new StringContent(json, System.Text.Encoding.UTF8, "application/json") });

    public static FakeAgentHandler Throwing(Exception ex) => new(_ => throw ex);

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        var headers = request.Headers.ToDictionary(h => h.Key, h => string.Join(",", h.Value));
        var body = request.Content is null ? null : await request.Content.ReadAsStringAsync(ct);
        Requests.Add(new SentRequest(request.Method, request.RequestUri!, headers, body));
        return respond(Requests.Count);
    }
}

/// <summary>Handler that never answers until the token is cancelled (simulates a hung agent).</summary>
public sealed class HangingHandler : HttpMessageHandler
{
    public int Calls { get; private set; }

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
    {
        Calls++;
        await Task.Delay(Timeout.InfiniteTimeSpan, ct);
        throw new InvalidOperationException("unreachable");
    }
}

public sealed class FakeCurrentUser : ICurrentUserContext
{
    public string? Email { get; init; } = "ana@correo.com";
    public Guid? UserId { get; init; } = Guid.Parse("11111111-2222-3333-4444-555555555555");
    public string? Name { get; init; } = "Ana Peña";
    public string? IpAddress { get; init; } = "127.0.0.1";
}

public sealed class FakeAuditLog : IAuditLogService
{
    public List<AuditLogEntry> Entries { get; } = [];
    public bool Fail { get; init; }

    public Task LogAsync(AuditLogEntry entry, CancellationToken ct = default)
    {
        if (Fail)
            throw new InvalidOperationException("audit store down");
        Entries.Add(entry);
        return Task.CompletedTask;
    }
}
