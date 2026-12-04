using apilayout.Application.DTOs.Roles;
using apilayout.Application.Validators.Roles;
using apilayout.Domain.Enums;

namespace apilayout.Tests.Agente;

public class PublishPermissionTests
{
    [Fact]
    public void Publish_is_its_own_flag_named_like_the_policy_action()
    {
        // The policy "Agente.Publish" matches the action NAME emitted in the JWT.
        Assert.Equal(32, (int)ModuleAction.Publish);
        Assert.Equal("Publish", ModuleAction.Publish.ToString());
    }

    [Theory]
    [InlineData(32, true)]
    [InlineData(63, true)]
    [InlineData(64, false)]
    [InlineData(-1, false)]
    public void Role_editor_accepts_the_publish_flag(int actions, bool valid)
    {
        var dto = new UpdateRolePermissionDto { ModuleId = Guid.NewGuid(), Actions = actions };

        var result = new UpdateRolePermissionValidator().Validate(dto);

        Assert.Equal(valid, result.IsValid);
    }
}
