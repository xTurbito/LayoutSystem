using apilayout.Application.Interfaces;
using apilayout.Infrastructure.Data;
using apilayout.Infrastructure.Options;
using apilayout.Infrastructure.Services;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace apilayout.Infrastructure.DependencyInjection;

public static class InfrastructureServiceExtensions
{
    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        services.AddDbContextPool<AppDbContext>(options =>
            options.UseNpgsql(configuration.GetConnectionString("Default"), npgsqlOptions =>
                npgsqlOptions.EnableRetryOnFailure(
                    maxRetryCount: 3,
                    maxRetryDelay: TimeSpan.FromSeconds(5),
                    errorCodesToAdd: null)));

        services.Configure<JwtOptions>(configuration.GetSection(JwtOptions.SectionName));
        services.AddHttpContextAccessor();
        services.AddScoped<IAuditLogService, AuditLogService>();
        services.AddScoped<ICurrentUserContext, CurrentUserContext>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IUserService, UserService>();
        services.AddScoped<IRolesService, RolesService>();

        // Módulo Agente: el timeout lo pone cada llamada (config vs chat), no el HttpClient.
        services.Configure<AgentOptions>(configuration.GetSection(AgentOptions.SectionName));
        services.AddHttpClient<IAgentConfigClient, AgentConfigClient>(client =>
            client.Timeout = System.Threading.Timeout.InfiniteTimeSpan);

        return services;
    }
}
