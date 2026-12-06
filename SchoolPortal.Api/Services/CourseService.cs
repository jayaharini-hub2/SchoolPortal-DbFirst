using System.Data.Common;
using Microsoft.EntityFrameworkCore;
using SchoolPortal.Api.Data;
using SchoolPortal.Api.DTOs;
using SchoolPortal.Api.Exceptions;
using SchoolPortal.Api.Models;

namespace SchoolPortal.Api.Services;

public interface ICourseService
{
    Task<List<CourseResponse>> GetAllAsync();
    Task<CourseResponse> GetByIdAsync(int id);
    Task<CourseResponse> CreateAsync(CourseRequest? request, int createdByUserId);
    Task<CourseResponse> UpdateAsync(int id, CourseRequest? request);
    Task DeleteAsync(int id);
}

/// <summary>
/// Business logic for courses: validates input, prevents duplicate codes,
/// calls the EF Core repository, and turns database failures into a safe
/// DataAccessException. THIS is the class the xUnit + Moq tests focus on.
/// </summary>
public class CourseService : ICourseService
{
    private readonly ICourseRepository _repository;

    public CourseService(ICourseRepository repository)
    {
        _repository = repository;
    }

    public async Task<List<CourseResponse>> GetAllAsync()
    {
        var courses = await RunAsync(() => _repository.GetAllAsync(), "Could not load courses.");
        return courses.Select(CourseResponse.FromEntity).ToList();
    }

    public async Task<CourseResponse> GetByIdAsync(int id)
    {
        ValidateId(id);

        var course = await RunAsync(() => _repository.GetByIdAsync(id), "Could not load the course.");
        if (course is null)
            throw new NotFoundException($"Course with id {id} was not found.");

        return CourseResponse.FromEntity(course);
    }

    public async Task<CourseResponse> CreateAsync(CourseRequest? request, int createdByUserId)
    {
        var valid = ValidateRequest(request);
        if (createdByUserId <= 0)
            throw new BadRequestException("A valid teacher id is required.");

        if (await RunAsync(() => _repository.CodeExistsAsync(valid.Code), "Could not create the course."))
            throw new ConflictException($"A course with code {valid.Code} already exists.");

        var course = new Course
        {
            Code = valid.Code,
            Title = valid.Title,
            Description = valid.Description,
            Credits = valid.Credits,
            CreatedByUserId = createdByUserId,
            CreatedAt = DateTime.UtcNow
        };

        var saved = await RunAsync(() => _repository.AddAsync(course), "Could not create the course.");
        return CourseResponse.FromEntity(saved);
    }

    public async Task<CourseResponse> UpdateAsync(int id, CourseRequest? request)
    {
        ValidateId(id);
        var valid = ValidateRequest(request);

        if (await RunAsync(() => _repository.CodeExistsAsync(valid.Code, id), "Could not update the course."))
            throw new ConflictException($"A course with code {valid.Code} already exists.");

        var course = new Course
        {
            Id = id,
            Code = valid.Code,
            Title = valid.Title,
            Description = valid.Description,
            Credits = valid.Credits,
            UpdatedAt = DateTime.UtcNow
        };

        var updated = await RunAsync(() => _repository.UpdateAsync(course), "Could not update the course.");
        if (!updated)
            throw new NotFoundException($"Course with id {id} was not found.");

        return CourseResponse.FromEntity(course);
    }

    public async Task DeleteAsync(int id)
    {
        ValidateId(id);

        var deleted = await RunAsync(() => _repository.DeleteAsync(id), "Could not delete the course.");
        if (!deleted)
            throw new NotFoundException($"Course with id {id} was not found.");
    }

    // ---------- helpers ----------

    private static void ValidateId(int id)
    {
        if (id <= 0)
            throw new BadRequestException("Id must be a positive number.");
    }

    /// <summary>Checks the request and returns a trimmed copy.</summary>
    private static CourseRequest ValidateRequest(CourseRequest? request)
    {
        if (request is null)
            throw new BadRequestException("Course data is required.");

        var code = request.Code?.Trim() ?? string.Empty;
        var title = request.Title?.Trim() ?? string.Empty;
        var description = string.IsNullOrWhiteSpace(request.Description) ? null : request.Description.Trim();

        if (code.Length == 0)
            throw new BadRequestException("Course code is required.");
        if (code.Length > 20)
            throw new BadRequestException("Course code must be 20 characters or fewer.");
        if (title.Length == 0)
            throw new BadRequestException("Course title is required.");
        if (title.Length > 150)
            throw new BadRequestException("Course title must be 150 characters or fewer.");
        if (description is { Length: > 1000 })
            throw new BadRequestException("Description must be 1000 characters or fewer.");
        if (request.Credits < 1 || request.Credits > 10)
            throw new BadRequestException("Credits must be between 1 and 10.");

        return new CourseRequest
        {
            Code = code.ToUpperInvariant(),
            Title = title,
            Description = description,
            Credits = request.Credits
        };
    }

    /// <summary>
    /// Runs a repository call and converts database errors into DataAccessException.
    ///   DbUpdateException -> EF failed to save (constraint violation, etc.)
    ///   DbException       -> SQL Server problem (SqlException derives from it), e.g. server down
    /// </summary>
    private static async Task<T> RunAsync<T>(Func<Task<T>> operation, string errorMessage)
    {
        try
        {
            return await operation();
        }
        catch (Exception ex) when (ex is DbUpdateException || ex is DbException)
        {
            throw new DataAccessException(errorMessage, ex);
        }
    }
}
