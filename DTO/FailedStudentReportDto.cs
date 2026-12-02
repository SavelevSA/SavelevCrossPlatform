namespace SavelevCrossPlatform.Dtos;

public record FailedStudentReportDto(
    int Id, List<string> Students, string Teacher, string Work, string Classroom,
    decimal DeviationPercent, bool Passed, string Conclusion, DateTimeOffset CheckedAt);
