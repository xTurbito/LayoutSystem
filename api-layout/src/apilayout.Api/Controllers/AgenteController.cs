using System.Text.Json;
using apilayout.Application.DTOs.Agente;
using apilayout.Application.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace apilayout.Api.Controllers;

/// <summary>
/// Módulo Agente: proxy server-side del contrato <c>/panel/config</c> del agente. No guarda nada propio;
/// regresa el status y el JSON del agente sin traducirlos (<c>{"codigo", "mensaje"}</c> en los rechazos).
/// </summary>
[ApiController]
[Route("api/agente")]
[Authorize]
[RequestSizeLimit(CuerpoMaximo)]
public class AgenteController(IAgentConfigClient agent) : ControllerBase
{
    /// <summary>Mismo tope que el agente (64 KB): más grande ni se manda.</summary>
    private const int CuerpoMaximo = 64 * 1024;

    [HttpGet("secciones")]
    [Authorize(Policy = "Agente.View")]
    public async Task<IActionResult> Secciones(CancellationToken ct) =>
        Reenviar(await agent.GetSeccionesAsync(ct));

    [HttpGet("borrador")]
    [Authorize(Policy = "Agente.View")]
    public async Task<IActionResult> Borrador(CancellationToken ct) =>
        Reenviar(await agent.GetBorradorAsync(ct));

    [HttpPut("borrador/{seccion}")]
    [Authorize(Policy = "Agente.Edit")]
    public async Task<IActionResult> GuardarBorrador(string seccion, [FromBody] JsonElement body, CancellationToken ct) =>
        Reenviar(await agent.GuardarBorradorAsync(seccion, body, ct));

    [HttpPost("borrador/{seccion}/descartar")]
    [Authorize(Policy = "Agente.Edit")]
    public async Task<IActionResult> Descartar(string seccion, [FromBody] JsonElement body, CancellationToken ct) =>
        Reenviar(await agent.DescartarBorradorAsync(seccion, body, ct));

    [HttpPost("borrador/{seccion}/rebase")]
    [Authorize(Policy = "Agente.Edit")]
    public async Task<IActionResult> Rebase(string seccion, [FromBody] JsonElement body, CancellationToken ct) =>
        Reenviar(await agent.RebaseBorradorAsync(seccion, body, ct));

    [HttpPost("secciones/{seccion}/publicar")]
    [Authorize(Policy = "Agente.Publish")]
    public async Task<IActionResult> Publicar(string seccion, [FromBody] JsonElement body, CancellationToken ct) =>
        Reenviar(await agent.PublicarAsync(seccion, body, ct));

    [HttpGet("versiones")]
    [Authorize(Policy = "Agente.View")]
    public async Task<IActionResult> Versiones(CancellationToken ct) =>
        Reenviar(await agent.GetVersionesAsync(ct));

    [HttpGet("versiones/{numero:int}")]
    [Authorize(Policy = "Agente.View")]
    public async Task<IActionResult> Version(int numero, CancellationToken ct) =>
        Reenviar(await agent.GetVersionAsync(numero, ct));

    [HttpPost("versiones/{numero:int}/revertir")]
    [Authorize(Policy = "Agente.Publish")]
    public async Task<IActionResult> Revertir(int numero, [FromBody] JsonElement body, CancellationToken ct) =>
        Reenviar(await agent.RevertirAsync(numero, body, ct));

    /// <param name="fuente"><c>borrador</c> (default del agente) o <c>publicada</c>.</param>
    /// <param name="version">Versión a ver.</param>
    /// <param name="borradores">Secciones separadas por coma.</param>
    /// <param name="ct">Cancelación del request.</param>
    [HttpGet("vista-previa")]
    [Authorize(Policy = "Agente.View")]
    public async Task<IActionResult> VistaPrevia(
        [FromQuery] string? fuente, [FromQuery] int? version, [FromQuery] string? borradores, CancellationToken ct)
    {
        var secciones = string.IsNullOrWhiteSpace(borradores)
            ? null
            : borradores.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);
        return Reenviar(await agent.VistaPreviaAsync(new VistaPreviaQuery(fuente, version, secciones), ct));
    }

    [HttpPost("chat")]
    [Authorize(Policy = "Agente.Edit")]
    public async Task<IActionResult> Chat([FromBody] ChatPruebaRequest request, CancellationToken ct) =>
        Reenviar(await agent.ChatAsync(request, ct));

    [HttpPost("chat/{sessionId}/reiniciar")]
    [Authorize(Policy = "Agente.Edit")]
    public async Task<IActionResult> ReiniciarChat(string sessionId, CancellationToken ct) =>
        Reenviar(await agent.ReiniciarChatAsync(sessionId, ct));

    private static ContentResult Reenviar(AgentResponse respuesta) => new()
    {
        StatusCode = respuesta.StatusCode,
        Content = respuesta.Body,
        ContentType = "application/json; charset=utf-8",
    };
}
