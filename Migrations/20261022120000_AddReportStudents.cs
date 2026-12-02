using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using SavelevCrossPlatform.Data;

#nullable disable

namespace SavelevCrossPlatform.Migrations;

[DbContext(typeof(LabDbContext))]
[Migration("20261022120000_AddReportStudents")]
public partial class AddReportStudents : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "Students",
            table: "Reports",
            type: "nvarchar(max)",
            nullable: false,
            defaultValue: "[]");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Students",
            table: "Reports");
    }
}
