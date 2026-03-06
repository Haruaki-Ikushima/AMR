using Microsoft.AspNetCore.Mvc;
using AMR.Server.Models;

namespace AMR.Server.Controllers
{
  [ApiController]
  [Route("api/[controller]")]
  public class UsersController : ControllerBase
  {
    private static readonly List<User> _users = new()
        {
            new User { Id = 0, Name = "haru", Email = "haruaki.ikushima@dc.kyocera.com" },
            new User { Id = 1, Name = "haru2", Email = "haruaki.ikushima2@dc.kyocera.com" }
        };

    private readonly ILogger<UsersController> _logger;

    public UsersController(ILogger<UsersController> logger)
    {
      _logger = logger;
    }

    [HttpGet]
    public ActionResult<IEnumerable<User>> Get([FromQuery] string? search)
    {
      if (string.IsNullOrWhiteSpace(search))
      {
        return Ok(_users);
      }

      var filteredUsers = _users.Where(u =>
          u.Name.Contains(search, StringComparison.OrdinalIgnoreCase) ||
          u.Email.Contains(search, StringComparison.OrdinalIgnoreCase)
      ).ToList();

      return Ok(filteredUsers);
    }

    [HttpGet("{id}")]
    public ActionResult<User> GetById(int id)
    {
      var user = _users.FirstOrDefault(u => u.Id == id);

      if (user == null)
      {
        return NotFound();
      }

      return Ok(user);
    }
  }
}
