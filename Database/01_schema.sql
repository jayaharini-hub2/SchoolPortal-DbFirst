/* =====================================================================
   SchoolPortal (EF DB FIRST) - database script
   In DB First the DATABASE is the source of truth:
     1. run this script in SSMS (F5)  -> tables + constraints + seed data
     2. run Scaffold-DbContext         -> EF generates the C# classes from these tables
   Safe to run again (it only creates what is missing).
   ===================================================================== */

IF DB_ID('SchoolPortalDbFirstDb') IS NULL
    CREATE DATABASE SchoolPortalDbFirstDb;
GO

USE SchoolPortalDbFirstDb;
GO

/* ---------------------------------------------------------------------
   TABLES:  Users (1) ----< (many) Courses
   --------------------------------------------------------------------- */

IF OBJECT_ID('dbo.Users', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users
    (
        Id            INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Users PRIMARY KEY,
        Name          NVARCHAR(100)     NOT NULL,
        DateOfBirth   DATE              NOT NULL,            -- scaffolds to C# DateOnly
        Designation   NVARCHAR(10)      NOT NULL
                      CONSTRAINT CK_Users_Designation CHECK (Designation IN ('Student', 'Teacher')),
        Email         NVARCHAR(256)     NOT NULL CONSTRAINT UQ_Users_Email UNIQUE,
        PasswordHash  NVARCHAR(200)     NOT NULL,            -- BCrypt hash, never the plain password
        CreatedAt     DATETIME2         NOT NULL CONSTRAINT DF_Users_CreatedAt DEFAULT SYSUTCDATETIME()
    );
END
GO

IF OBJECT_ID('dbo.Courses', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Courses
    (
        Id               INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_Courses PRIMARY KEY,
        Code             NVARCHAR(20)      NOT NULL CONSTRAINT UQ_Courses_Code UNIQUE,
        Title            NVARCHAR(150)     NOT NULL,
        Description      NVARCHAR(1000)    NULL,
        Credits          INT               NOT NULL
                         CONSTRAINT CK_Courses_Credits CHECK (Credits BETWEEN 1 AND 10),
        CreatedByUserId  INT               NOT NULL
                         CONSTRAINT FK_Courses_Users FOREIGN KEY REFERENCES dbo.Users(Id),
        CreatedAt        DATETIME2         NOT NULL CONSTRAINT DF_Courses_CreatedAt DEFAULT SYSUTCDATETIME(),
        UpdatedAt        DATETIME2         NULL
    );
END
GO

/* ---------------------------------------------------------------------
   SEED DATA (only inserted when the tables are empty)
   Login:  teacher@school.com  /  Teacher@123
   --------------------------------------------------------------------- */

IF NOT EXISTS (SELECT 1 FROM dbo.Users)
BEGIN
    INSERT INTO dbo.Users (Name, DateOfBirth, Designation, Email, PasswordHash)
    VALUES (N'Demo Teacher', '1985-06-15', N'Teacher', N'teacher@school.com',
            N'$2a$11$HjZ8nyF5YMOLB5qDeK4YXOTeaS8qyvf640jQCbLY2QrDEX53lx8uq');   -- BCrypt("Teacher@123")
END
GO

IF NOT EXISTS (SELECT 1 FROM dbo.Courses)
BEGIN
    DECLARE @teacherId INT = (SELECT Id FROM dbo.Users WHERE Email = N'teacher@school.com');

    INSERT INTO dbo.Courses (Code, Title, Description, Credits, CreatedByUserId)
    VALUES
        (N'CS101',  N'Introduction to Programming',     N'Variables, loops and functions in C#. No experience needed.', 3, @teacherId),
        (N'DB120',  N'Relational Database Design',      N'Tables, keys, normalization, joins and subqueries in SQL Server.', 4, @teacherId),
        (N'WEB160', N'Web Development with React',      N'Components, state, hooks and calling a Web API with Axios.', 4, @teacherId);
END
GO

PRINT 'SchoolPortalDbFirstDb is ready. Next: Scaffold-DbContext in Visual Studio.';
