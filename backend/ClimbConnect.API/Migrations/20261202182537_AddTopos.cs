using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClimbConnect.API.Migrations
{
    /// <inheritdoc />
    public partial class AddTopos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "TopoImageId",
                table: "Routes",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "TopoLine",
                table: "Routes",
                type: "TEXT",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "TopoImages",
                columns: table => new
                {
                    Id = table.Column<int>(type: "INTEGER", nullable: false)
                        .Annotation("Sqlite:Autoincrement", true),
                    SectorId = table.Column<int>(type: "INTEGER", nullable: false),
                    ImageUrl = table.Column<string>(type: "TEXT", nullable: false),
                    Title = table.Column<string>(type: "TEXT", nullable: true),
                    SortOrder = table.Column<int>(type: "INTEGER", nullable: false),
                    CreatedAtUtc = table.Column<DateTime>(type: "TEXT", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_TopoImages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_TopoImages_Sectors_SectorId",
                        column: x => x.SectorId,
                        principalTable: "Sectors",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Routes_TopoImageId",
                table: "Routes",
                column: "TopoImageId");

            migrationBuilder.CreateIndex(
                name: "IX_TopoImages_SectorId",
                table: "TopoImages",
                column: "SectorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Routes_TopoImages_TopoImageId",
                table: "Routes",
                column: "TopoImageId",
                principalTable: "TopoImages",
                principalColumn: "Id",
                onDelete: ReferentialAction.SetNull);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Routes_TopoImages_TopoImageId",
                table: "Routes");

            migrationBuilder.DropTable(
                name: "TopoImages");

            migrationBuilder.DropIndex(
                name: "IX_Routes_TopoImageId",
                table: "Routes");

            migrationBuilder.DropColumn(
                name: "TopoImageId",
                table: "Routes");

            migrationBuilder.DropColumn(
                name: "TopoLine",
                table: "Routes");
        }
    }
}
