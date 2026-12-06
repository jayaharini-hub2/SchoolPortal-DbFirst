using Microsoft.EntityFrameworkCore;
using Moq;
using SchoolPortal.Api.Data;
using SchoolPortal.Api.DTOs;
using SchoolPortal.Api.Exceptions;
using SchoolPortal.Api.Models;
using SchoolPortal.Api.Services;

namespace SchoolPortal.Api.Tests.Services;

/// <summary>
/// Unit tests for CourseService.
/// The EF Core repository is MOCKED with Moq, so no database (and no scaffolded DbContext) is needed.
/// Every test follows Arrange - Act - Assert.
/// </summary>
public class CourseServiceTests
{
    private readonly Mock<ICourseRepository> _repositoryMock;
    private readonly CourseService _service;

    public CourseServiceTests()
    {
        _repositoryMock = new Mock<ICourseRepository>();
        _service = new CourseService(_repositoryMock.Object);
    }

    private static CourseRequest ValidRequest() => new()
    {
        Code = "cs101",
        Title = "Intro to Programming",
        Description = "Basics of C#",
        Credits = 3
    };

    private static Course SampleCourse(int id, string code) => new()
    {
        Id = id,
        Code = code,
        Title = "Course " + code,
        Credits = 3,
        CreatedByUserId = 1,
        CreatedByUser = new User { Id = 1, Name = "Tina Teacher" }
    };

    // ================= READ =================

    [Fact]
    public async Task GetAllAsync_ReturnsAllCourses_WithTeacherName()
    {
        // Arrange
        _repositoryMock.Setup(r => r.GetAllAsync())
            .ReturnsAsync(new List<Course> { SampleCourse(1, "CS101"), SampleCourse(2, "CS102") });

        // Act
        var result = await _service.GetAllAsync();

        // Assert
        Assert.Equal(2, result.Count);
        Assert.Equal("Tina Teacher", result[0].CreatedByName);   // mapped from the navigation property
        _repositoryMock.Verify(r => r.GetAllAsync(), Times.Once);
    }

    [Fact]
    public async Task GetByIdAsync_ExistingId_ReturnsCourse()
    {
        _repositoryMock.Setup(r => r.GetByIdAsync(1)).ReturnsAsync(SampleCourse(1, "CS101"));

        var result = await _service.GetByIdAsync(1);

        Assert.Equal("CS101", result.Code);
    }

    [Fact]
    public async Task GetByIdAsync_MissingId_ThrowsNotFoundException()
    {
        _repositoryMock.Setup(r => r.GetByIdAsync(99)).ReturnsAsync((Course?)null);

        var ex = await Assert.ThrowsAsync<NotFoundException>(() => _service.GetByIdAsync(99));

        Assert.Contains("99", ex.Message);
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5)]
    public async Task GetByIdAsync_InvalidId_ThrowsBadRequest_AndNeverCallsRepository(int invalidId)
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _service.GetByIdAsync(invalidId));

        _repositoryMock.Verify(r => r.GetByIdAsync(It.IsAny<int>()), Times.Never);
    }

    // ================= CREATE =================

    [Fact]
    public async Task CreateAsync_ValidRequest_SavesCourseAndReturnsNewId()
    {
        // Arrange: code is free, and AddAsync "saves" by giving the course an Id (like the database would)
        _repositoryMock.Setup(r => r.CodeExistsAsync("CS101", null)).ReturnsAsync(false);
        _repositoryMock.Setup(r => r.AddAsync(It.IsAny<Course>()))
            .ReturnsAsync((Course c) => { c.Id = 10; return c; });

        // Act
        var result = await _service.CreateAsync(ValidRequest(), createdByUserId: 5);

        // Assert
        Assert.Equal(10, result.Id);
        Assert.Equal("CS101", result.Code);            // trimmed + upper-cased
        Assert.Equal(5, result.CreatedByUserId);
        _repositoryMock.Verify(r => r.AddAsync(It.Is<Course>(c =>
            c.Code == "CS101" && c.Title == "Intro to Programming" && c.Credits == 3 && c.CreatedByUserId == 5)),
            Times.Once);
    }

    [Fact]
    public async Task CreateAsync_DuplicateCode_ThrowsConflict_AndDoesNotSave()
    {
        _repositoryMock.Setup(r => r.CodeExistsAsync("CS101", null)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _service.CreateAsync(ValidRequest(), 5));

        _repositoryMock.Verify(r => r.AddAsync(It.IsAny<Course>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_NullRequest_ThrowsBadRequest()
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _service.CreateAsync(null, 5));

        _repositoryMock.Verify(r => r.AddAsync(It.IsAny<Course>()), Times.Never);
    }

    [Theory]
    [InlineData("", "Intro", 3)]          // empty code
    [InlineData("   ", "Intro", 3)]       // whitespace code
    [InlineData("CS101", "", 3)]          // empty title
    [InlineData("CS101", "Intro", 0)]     // credits too low
    [InlineData("CS101", "Intro", 11)]    // credits too high
    [InlineData("CODE-THAT-IS-WAY-TOO-LONG", "Intro", 3)] // code > 20 chars
    public async Task CreateAsync_InvalidValues_ThrowsBadRequest(string code, string title, int credits)
    {
        var request = new CourseRequest { Code = code, Title = title, Credits = credits };

        await Assert.ThrowsAsync<BadRequestException>(() => _service.CreateAsync(request, 5));

        _repositoryMock.Verify(r => r.AddAsync(It.IsAny<Course>()), Times.Never);
    }

    [Fact]
    public async Task CreateAsync_InvalidTeacherId_ThrowsBadRequest()
    {
        await Assert.ThrowsAsync<BadRequestException>(() => _service.CreateAsync(ValidRequest(), 0));
    }

    // ================= UPDATE =================

    [Fact]
    public async Task UpdateAsync_ExistingCourse_ReturnsUpdatedCourse()
    {
        _repositoryMock.Setup(r => r.CodeExistsAsync("CS101", 1)).ReturnsAsync(false);
        _repositoryMock.Setup(r => r.UpdateAsync(It.Is<Course>(c => c.Id == 1))).ReturnsAsync(true);

        var result = await _service.UpdateAsync(1, ValidRequest());

        Assert.Equal(1, result.Id);
        Assert.Equal("Intro to Programming", result.Title);
        Assert.NotNull(result.UpdatedAt);
    }

    [Fact]
    public async Task UpdateAsync_MissingCourse_ThrowsNotFoundException()
    {
        _repositoryMock.Setup(r => r.CodeExistsAsync(It.IsAny<string>(), It.IsAny<int?>())).ReturnsAsync(false);
        _repositoryMock.Setup(r => r.UpdateAsync(It.IsAny<Course>())).ReturnsAsync(false);

        await Assert.ThrowsAsync<NotFoundException>(() => _service.UpdateAsync(42, ValidRequest()));
    }

    [Fact]
    public async Task UpdateAsync_CodeUsedByAnotherCourse_ThrowsConflict()
    {
        _repositoryMock.Setup(r => r.CodeExistsAsync("CS101", 2)).ReturnsAsync(true);

        await Assert.ThrowsAsync<ConflictException>(() => _service.UpdateAsync(2, ValidRequest()));

        _repositoryMock.Verify(r => r.UpdateAsync(It.IsAny<Course>()), Times.Never);
    }

    // ================= DELETE =================

    [Fact]
    public async Task DeleteAsync_ExistingCourse_CallsRepositoryOnce()
    {
        _repositoryMock.Setup(r => r.DeleteAsync(1)).ReturnsAsync(true);

        await _service.DeleteAsync(1);

        _repositoryMock.Verify(r => r.DeleteAsync(1), Times.Once);
    }

    [Fact]
    public async Task DeleteAsync_MissingCourse_ThrowsNotFoundException()
    {
        _repositoryMock.Setup(r => r.DeleteAsync(77)).ReturnsAsync(false);

        await Assert.ThrowsAsync<NotFoundException>(() => _service.DeleteAsync(77));
    }

    // ================= EXCEPTION HANDLING (EF Core failures) =================

    [Fact]
    public async Task CreateAsync_WhenSaveChangesFails_ThrowsDataAccessException()
    {
        // Arrange: EF throws DbUpdateException when SaveChanges fails (e.g. constraint violation)
        _repositoryMock.Setup(r => r.CodeExistsAsync(It.IsAny<string>(), null)).ReturnsAsync(false);
        _repositoryMock.Setup(r => r.AddAsync(It.IsAny<Course>()))
            .ThrowsAsync(new DbUpdateException("Saving failed"));

        // Act
        var ex = await Assert.ThrowsAsync<DataAccessException>(() => _service.CreateAsync(ValidRequest(), 5));

        // Assert: safe message for the user, original EF exception kept for logging
        Assert.Equal("Could not create the course.", ex.Message);
        Assert.IsType<DbUpdateException>(ex.InnerException);
    }

    [Fact]
    public async Task DeleteAsync_WhenSaveChangesFails_ThrowsDataAccessException()
    {
        _repositoryMock.Setup(r => r.DeleteAsync(1)).ThrowsAsync(new DbUpdateException("Delete failed"));

        await Assert.ThrowsAsync<DataAccessException>(() => _service.DeleteAsync(1));
    }

    [Fact]
    public async Task GetAllAsync_UnexpectedError_IsNotHidden()
    {
        // Only database errors are converted; programming errors still surface (and become HTTP 500 in middleware)
        _repositoryMock.Setup(r => r.GetAllAsync()).ThrowsAsync(new InvalidOperationException("bug"));

        await Assert.ThrowsAsync<InvalidOperationException>(() => _service.GetAllAsync());
    }
}
