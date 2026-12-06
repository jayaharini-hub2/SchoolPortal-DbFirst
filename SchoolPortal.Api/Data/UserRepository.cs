using Microsoft.EntityFrameworkCore;
using SchoolPortal.Api.Models;

namespace SchoolPortal.Api.Data;

/// <summary>EF Core implementation of IUserRepository.</summary>
public class UserRepository : IUserRepository
{
    private readonly SchoolPortalDbFirstContext _db;

    public UserRepository(SchoolPortalDbFirstContext db)
    {
        _db = db;
    }

    public Task<User?> GetByEmailAsync(string email) =>
        _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Email == email);

    public async Task<User> AddAsync(User user)
    {
        _db.Users.Add(user);
        await _db.SaveChangesAsync();
        return user;
    }
}
