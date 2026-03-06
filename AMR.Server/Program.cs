using System.Diagnostics;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.

builder.Services.AddControllers();
// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("/index.html");

// ── Python Simulator バックエンド自動起動 ─────────────────────────────────
var simConfig = app.Configuration.GetSection("Simulator");
var pythonExe = simConfig["PythonExe"] ?? "python";
var mainPyPath = Path.GetFullPath(
    Path.Combine(AppContext.BaseDirectory, simConfig["MainPyPath"] ?? "../simulator_backend/main.py"));
var port = simConfig["Port"] ?? "8000";

var psi = new ProcessStartInfo
{
    FileName = pythonExe,
    Arguments = $"\"{mainPyPath}\"",
    WorkingDirectory = Path.GetDirectoryName(mainPyPath)!,
    UseShellExecute = false,
    CreateNoWindow = true,
};

Process? simulatorProcess = null;
try
{
    simulatorProcess = Process.Start(psi);
    app.Logger.LogInformation("[Simulator] Python backend started (PID {Pid}) on port {Port}",
        simulatorProcess?.Id, port);
}
catch (Exception ex)
{
    app.Logger.LogWarning("[Simulator] Python backend の起動に失敗しました: {Message}", ex.Message);
}

var lifetime = app.Services.GetRequiredService<IHostApplicationLifetime>();
lifetime.ApplicationStopping.Register(() =>
{
    try
    {
        if (simulatorProcess is { HasExited: false })
        {
            simulatorProcess.Kill(entireProcessTree: true);
            app.Logger.LogInformation("[Simulator] Python backend を停止しました");
        }
    }
    catch { /* ignore */ }
});
// ─────────────────────────────────────────────────────────────────────────────

app.Run();
