using SchoolPortal.Api.Models;

namespace SchoolPortal.Api.DTOs;

/// <summary>
/// What the API returns for a course.
/// We don't return the EF entity directly: Course -> CreatedByUser (User) -> Courses -> Course...
/// would loop forever in JSON and would also expose the teacher's PasswordHash.
/// </summary>
public class CourseResponse
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int Credits { get; set; }
    public int CreatedByUserId { get; set; }
    public string? CreatedByName { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public static CourseResponse FromEntity(Course course) => new()
    {
        Id = course.Id,
        Code = course.Code,
        Title = course.Title,
        Description = course.Description,
        Credits = course.Credits,
        CreatedByUserId = course.CreatedByUserId,
        CreatedByName = course.CreatedByUser?.Name,
        CreatedAt = course.CreatedAt,
        UpdatedAt = course.UpdatedAt
    };
}
