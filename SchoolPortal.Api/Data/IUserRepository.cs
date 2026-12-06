using SchoolPortal.Api.Models;

namespace SchoolPortal.Api.Data;

/// <summary>Repository contract for user accounts.</summary>
public interface IUserRepository
{
    Task<User?> GetByEmailAsync(string email);
    Task<User> AddAsync(User user);
}
