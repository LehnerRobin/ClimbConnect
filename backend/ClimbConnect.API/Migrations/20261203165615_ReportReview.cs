using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClimbConnect.API.Migrations
{
    /// <inheritdoc />
    public partial class ReportReview : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "ResolutionNote",
                table: "Reports",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ResolvedAtUtc",
                table: "Reports",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<DateTime>(
                name: "ReviewedAtUtc",
                table: "Reports",
                type: "TEXT",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "SectorId",
                table: "Reports",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_Reports_SectorId",
                table: "Reports",
                column: "SectorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Reports_Sectors_SectorId",
                table: "Reports",
                column: "SectorId",
                principalTable: "Sectors",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            // Bisher waren Reports sofort öffentlich ("Open"). Sie gelten als bereits geprüft
            // und bleiben als freigegebene Warnungen sichtbar (#224).
            migrationBuilder.Sql(
                "UPDATE Reports SET Status = 'Approved', ReviewedAtUtc = CreatedAtUtc WHERE Status = 'Open';");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Zurück zum alten Ablauf: sichtbar = "Open", alles andere = "Resolved"
            migrationBuilder.Sql(
                "UPDATE Reports SET Status = CASE WHEN Status IN ('Pending', 'Approved') THEN 'Open' ELSE 'Resolved' END;");

            migrationBuilder.DropForeignKey(
                name: "FK_Reports_Sectors_SectorId",
                table: "Reports");

            migrationBuilder.DropIndex(
                name: "IX_Reports_SectorId",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "ResolutionNote",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "ResolvedAtUtc",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "ReviewedAtUtc",
                table: "Reports");

            migrationBuilder.DropColumn(
                name: "SectorId",
                table: "Reports");
        }
    }
}
