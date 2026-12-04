namespace apilayout.Application.DTOs.Agente;

/// <summary>
/// Respuesta del agente tal cual: el status HTTP y el cuerpo JSON. El módulo Agente no traduce los
/// rechazos del contrato (<c>{"codigo", "mensaje"}</c>); el front decide con <c>codigo</c>.
/// </summary>
/// <param name="StatusCode">Status HTTP que respondió el agente (o el del proxy si no hubo respuesta).</param>
/// <param name="Body">Cuerpo JSON sin modificar.</param>
public sealed record AgentResponse(int StatusCode, string Body);

/// <summary>Mensaje del chat de prueba que manda el panel.</summary>
/// <param name="SessionId">Id de la conversación elegido por el front; el proxy lo amarra al usuario.</param>
/// <param name="Mensaje">Texto del mensaje.</param>
/// <param name="Borradores">Secciones a aplicar con su borrador; <c>null</c> = todas.</param>
public sealed record ChatPruebaRequest(string SessionId, string Mensaje, IReadOnlyList<string>? Borradores);

/// <summary>Parámetros de <c>GET /vista-previa</c>; los vacíos no se mandan.</summary>
/// <param name="Fuente"><c>borrador</c> o <c>publicada</c>.</param>
/// <param name="Version">Número de versión a ver.</param>
/// <param name="Borradores">Con <c>fuente=borrador</c>, qué secciones aplicar.</param>
public sealed record VistaPreviaQuery(string? Fuente, int? Version, IReadOnlyList<string>? Borradores);
