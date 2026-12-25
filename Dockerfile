# ============================================
# LibrairiePro - Multi-stage Docker build
# ============================================

# Stage 1: Build
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build

COPY pom.xml .
COPY backend/pom.xml backend/

# Download dependencies (cached layer)
RUN mvn -B -pl backend dependency:go-offline -DskipTests

# Copy source and build
COPY backend/src backend/src
RUN mvn -B clean package -DskipTests -pl backend

# Stage 2: Runtime
FROM eclipse-temurin:21-jre-alpine

WORKDIR /app

# Install postgresql-client for pg_dump (backup feature)
RUN apk add --no-cache postgresql-client tzdata

# Create non-root user
RUN addgroup -S app && adduser -S app -G app

# Copy JAR
COPY --from=build /build/backend/target/librairiepro-backend.jar app.jar

# Directories
RUN mkdir -p /app/backups /app/logs && chown -R app:app /app
USER app

EXPOSE 8080

ENV JAVA_OPTS="-Xms256m -Xmx512m"

HEALTHCHECK --interval=30s --timeout=5s --start-period=60s --retries=3 \
  CMD wget -qO- http://localhost:8080/api/health || exit 1

ENTRYPOINT ["sh", "-c", "java $JAVA_OPTS -jar app.jar"]
