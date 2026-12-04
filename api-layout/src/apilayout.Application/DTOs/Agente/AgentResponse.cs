namespace apilayout.Application.DTOs.Agente;

/// <summary>
/// Respuesta del agente tal cual: el status HTTP y el cuerpo JSON. El módulo Agente no traduce los
/// rechazos del contrato (<c>{"codigo", "mensaje"}</c>); el front decide con <c>codigo</c>.
/// </summary>
/// <param name="StatusCode">Status HTTP que respondió el agente (o el del proxy si no hubo respuesta).</param>
/// <param name="Body">Cuerpo JSON sin modificar.</param>
public sealed record AgentResponse(int StatusCode, string Body);
