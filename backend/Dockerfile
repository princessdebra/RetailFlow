# --- Build stage ---
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /build

# Cache dependencies separately from source so a source-only change doesn't
# re-download the world.
COPY pom.xml .
RUN mvn -B dependency:go-offline

COPY src ./src
RUN mvn -B clean package -DskipTests

# --- Runtime stage ---
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Run as a non-root user.
RUN addgroup -S retailflow && adduser -S retailflow -G retailflow
COPY --from=build /build/target/retailflow-pos-*.jar app.jar
RUN chown retailflow:retailflow app.jar
USER retailflow

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
