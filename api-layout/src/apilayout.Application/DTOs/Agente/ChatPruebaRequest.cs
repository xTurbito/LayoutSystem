namespace apilayout.Application.DTOs.Agente;

/// <summary>Mensaje del chat de prueba que manda el panel.</summary>
/// <param name="SessionId">Id de la conversación elegido por el front; el proxy lo amarra al usuario.</param>
/// <param name="Mensaje">Texto del mensaje.</param>
/// <param name="Borradores">Secciones a aplicar con su borrador; <c>null</c> = todas.</param>
public sealed record ChatPruebaRequest(string SessionId, string Mensaje, IReadOnlyList<string>? Borradores);
