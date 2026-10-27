# Ảnh Docker cho các dịch vụ Java (dùng chung một file cho cả 10 dịch vụ).
# Bước build giống hệt nhau cho mọi dịch vụ nên Docker chỉ build một lần, mỗi dịch vụ lấy file jar của mình.
#   docker build --build-arg SERVICE=identity-service -t viecsv/identity-service services
# Thường không gọi tay: docker-compose.prod.yml ở thư mục gốc gọi file này cho từng dịch vụ.

FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /src
# Tải thư viện trước (chỉ chạy lại khi pom.xml đổi), rồi mới chép mã nguồn
COPY pom.xml ./
COPY common-lib/pom.xml common-lib/
COPY discovery-server/pom.xml discovery-server/
COPY api-gateway/pom.xml api-gateway/
COPY identity-service/pom.xml identity-service/
COPY recruitment-service/pom.xml recruitment-service/
COPY chat-service/pom.xml chat-service/
COPY notification-service/pom.xml notification-service/
COPY payment-service/pom.xml payment-service/
COPY review-service/pom.xml review-service/
COPY moderation-service/pom.xml moderation-service/
COPY assistant-service/pom.xml assistant-service/
RUN --mount=type=cache,target=/root/.m2 mvn -q -B dependency:go-offline -DexcludeArtifactIds=common-lib || true
COPY . .
RUN --mount=type=cache,target=/root/.m2 mvn -q -B -DskipTests package

FROM eclipse-temurin:21-jre
ARG SERVICE
WORKDIR /app
COPY --from=build /src/${SERVICE}/target/${SERVICE}-0.0.1-SNAPSHOT.jar app.jar
# Giờ Việt Nam: hạn nộp hồ sơ, "hôm nay", thống kê theo ngày đều tính theo giờ máy
ENV TZ=Asia/Ho_Chi_Minh \
    JAVA_OPTS="-Xmx256m"
ENTRYPOINT ["sh", "-c", "exec java $JAVA_OPTS -Duser.timezone=Asia/Ho_Chi_Minh -jar app.jar"]
