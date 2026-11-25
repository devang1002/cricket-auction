# Stage 1: Build .NET 10 solution
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

# Copy csproj files for layer caching
COPY CricketAuction.API/CricketAuction.API.csproj CricketAuction.API/
COPY CricketAuction.Application/CricketAuction.Application.csproj CricketAuction.Application/
COPY CricketAuction.Domain/CricketAuction.Domain.csproj CricketAuction.Domain/
COPY CricketAuction.Infrastructure/CricketAuction.Infrastructure.csproj CricketAuction.Infrastructure/
COPY CricketAuction.Persistence/CricketAuction.Persistence.csproj CricketAuction.Persistence/
COPY CricketHeroes.API/CricketHeroes.API.csproj CricketHeroes.API/
COPY CricketHeroes.Application/CricketHeroes.Application.csproj CricketHeroes.Application/
COPY CricketHeroes.Domain/CricketHeroes.Domain.csproj CricketHeroes.Domain/
COPY CricketHeroes.Infrastructure/CricketHeroes.Infrastructure.csproj CricketHeroes.Infrastructure/

# Restore dependencies
RUN dotnet restore CricketAuction.API/CricketAuction.API.csproj

# Copy remaining source code
COPY . .

# Publish release output
WORKDIR /src/CricketAuction.API
RUN dotnet publish CricketAuction.API.csproj -c Release -o /app/publish /p:UseAppHost=false

# Stage 2: ASP.NET Core Runtime
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
COPY --from=build /app/publish .

# Expose ports (Render automatically routes to $PORT)
ENV ASPNETCORE_URLS=http://+:5000
EXPOSE 5000 10000 80

ENTRYPOINT ["dotnet", "CricketAuction.API.dll"]
