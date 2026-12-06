using System.Text.Json;
using apilayout.Application.DTOs.Agente;

namespace apilayout.Application.Interfaces;

/// <summary>
/// Cliente del contrato <c>/panel/config</c> del agente (motor de config de agent-core).
/// Cada método es una ruta del contrato; los cuerpos van tal cual y la respuesta regresa tal cual.
/// Las escrituras exitosas quedan en la auditoría del panel.
/// </summary>
public interface IAgentConfigClient
{
    /// <summary><c>GET /secciones</c>: secciones registradas con su JSON Schema.</summary>
    Task<AgentResponse> GetSeccionesAsync(CancellationToken ct = default);

    /// <summary><c>GET /borrador</c>: estado de todas las secciones.</summary>
    Task<AgentResponse> GetBorradorAsync(CancellationToken ct = default);

    /// <summary><c>PUT /borrador/{seccion}</c> con <c>{contenido, revision_base}</c>. Nunca se reintenta.</summary>
    Task<AgentResponse> GuardarBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default);

    /// <summary><c>POST /borrador/{seccion}/descartar</c> con <c>{revision_base}</c>.</summary>
    Task<AgentResponse> DescartarBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default);

    /// <summary><c>POST /borrador/{seccion}/rebase</c> con <c>{revision_base}</c>.</summary>
    Task<AgentResponse> RebaseBorradorAsync(string seccion, JsonElement body, CancellationToken ct = default);

    /// <summary><c>POST /secciones/{seccion}/publicar</c> con <c>{revision, nota}</c>. No es idempotente: nunca se reintenta.</summary>
    Task<AgentResponse> PublicarAsync(string seccion, JsonElement body, CancellationToken ct = default);

    /// <summary><c>GET /versiones</c>: historial sin contenido.</summary>
    Task<AgentResponse> GetVersionesAsync(CancellationToken ct = default);

    /// <summary><c>GET /versiones/{numero}</c>: una versión con su snapshot.</summary>
    Task<AgentResponse> GetVersionAsync(int numero, CancellationToken ct = default);

    /// <summary><c>POST /versiones/{numero}/revertir</c> con <c>{version_base, nota}</c>. No es idempotente: nunca se reintenta.</summary>
    Task<AgentResponse> RevertirAsync(int numero, JsonElement body, CancellationToken ct = default);

    /// <summary><c>GET /vista-previa</c>: el texto que vería el modelo.</summary>
    Task<AgentResponse> VistaPreviaAsync(VistaPreviaQuery query, CancellationToken ct = default);

    /// <summary><c>POST /chat</c>: un turno del chat de prueba, en una sesión del usuario actual.</summary>
    Task<AgentResponse> ChatAsync(ChatPruebaRequest request, CancellationToken ct = default);

    /// <summary><c>POST /chat/{session_id}/reiniciar</c>: borra esa conversación de prueba del usuario actual.</summary>
    Task<AgentResponse> ReiniciarChatAsync(string sessionId, CancellationToken ct = default);
}
