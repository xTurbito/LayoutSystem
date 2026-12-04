namespace apilayout.Domain.Enums;

[Flags]
public enum ModuleAction
{
    None    = 0,
    View    = 1 << 0,  // 1
    Create  = 1 << 1,  // 2
    Edit    = 1 << 2,  // 4
    Delete  = 1 << 3,  // 8
    Export  = 1 << 4,  // 16
    // El NOMBRE del miembro es la acción de la policy ("Agente.Publish"): renombrarlo rompe la autorización.
    Publish = 1 << 5,  // 32
}
