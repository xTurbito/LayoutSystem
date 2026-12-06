namespace apilayout.Infrastructure.Options;

/// <summary>
/// Conexión al agente (sección <c>Agent</c>). La <see cref="ApiKey"/> es la <c>PANEL_API_KEY</c> del
/// agente: va en user-secrets o variables de entorno, nunca en appsettings.json ni en el front.
/// </summary>
public sealed class AgentOptions
{
    public const string SectionName = "Agent";

    /// <summary>URL base del agente, sin <c>/panel/config</c> (ej. <c>http://localhost:8000</c>).</summary>
    public string BaseUrl { get; set; } = string.Empty;

    /// <summary>Clave Bearer del contrato.</summary>
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>Tiempo máximo por llamada de configuración.</summary>
    public int TimeoutSeconds { get; set; } = 15;

    /// <summary>Tiempo máximo del chat de prueba (el agente llama al LLM y puede caer al respaldo).</summary>
    public int ChatTimeoutSeconds { get; set; } = 90;

    /// <summary>Hay URL http(s) válida y clave; sin esto el módulo responde 503 sin llamar.</summary>
    public bool Configurado =>
        Uri.TryCreate(BaseUrl, UriKind.Absolute, out var uri)
        && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps)
        && !string.IsNullOrWhiteSpace(ApiKey);
}
