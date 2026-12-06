namespace apilayout.Application.DTOs.Agente;

/// <summary>Parámetros de <c>GET /vista-previa</c>; los vacíos no se mandan.</summary>
/// <param name="Fuente"><c>borrador</c> o <c>publicada</c>.</param>
/// <param name="Version">Número de versión a ver.</param>
/// <param name="Borradores">Con <c>fuente=borrador</c>, qué secciones aplicar.</param>
public sealed record VistaPreviaQuery(string? Fuente, int? Version, IReadOnlyList<string>? Borradores);
