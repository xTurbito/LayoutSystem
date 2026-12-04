namespace apilayout.Application.Interfaces;

public interface ICurrentUserContext
{
    string? Email { get; }
    Guid? UserId { get; }
    /// <summary>Nombre visible del usuario (claim "name" del JWT).</summary>
    string? Name { get; }
    string? IpAddress { get; }
}
