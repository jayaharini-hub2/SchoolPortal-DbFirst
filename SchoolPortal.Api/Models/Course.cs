using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

namespace SchoolPortal.Api.Models;

[Index("Code", Name = "UQ_Courses_Code", IsUnique = true)]
public partial class Course
{
    [Key]
    public int Id { get; set; }

    [StringLength(20)]
    public string Code { get; set; } = null!;

    [StringLength(150)]
    public string Title { get; set; } = null!;

    [StringLength(1000)]
    public string? Description { get; set; }

    public int Credits { get; set; }

    public int CreatedByUserId { get; set; }

    public DateTime CreatedAt { get; set; }

    public DateTime? UpdatedAt { get; set; }

    [ForeignKey("CreatedByUserId")]
    [InverseProperty("Courses")]
    public virtual User CreatedByUser { get; set; } = null!;
}
