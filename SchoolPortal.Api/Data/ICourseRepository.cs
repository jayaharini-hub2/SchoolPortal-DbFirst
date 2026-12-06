using SchoolPortal.Api.Models;

namespace SchoolPortal.Api.Data;

/// <summary>
/// Repository contract for courses. The service depends on this INTERFACE,
/// so unit tests can replace it with a Moq mock and never touch SQL Server.
/// </summary>
public interface ICourseRepository
{
    Task<List<Course>> GetAllAsync();
    Task<Course?> GetByIdAsync(int id);
    Task<bool> CodeExistsAsync(string code, int? excludeCourseId = null);
    Task<Course> AddAsync(Course course);
    Task<bool> UpdateAsync(Course course);      // false = not found
    Task<bool> DeleteAsync(int id);             // false = not found
}
