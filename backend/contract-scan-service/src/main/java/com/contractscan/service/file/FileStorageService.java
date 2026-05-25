package com.contractscan.service.file;

import com.contractscan.common.exception.BusinessExceptions;
import io.minio.GetObjectArgs;
import io.minio.GetPresignedObjectUrlArgs;
import io.minio.MinioClient;
import io.minio.RemoveObjectArgs;
import io.minio.http.Method;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Service
public class FileStorageService {

    private final MinioClient minioClient;
    private final String bucketName;
    private final int presignedExpirySeconds;

    public FileStorageService(
            MinioClient minioClient,
            @Value("${minio.bucket}") String bucketName,
            @Value("${minio.presigned-expiry}") int presignedExpirySeconds) {
        this.minioClient = minioClient;
        this.bucketName = bucketName;
        this.presignedExpirySeconds = presignedExpirySeconds;
    }

    public String generateUploadUrl(String workspaceId, String fileName) {
        String objectKey = buildObjectKey(workspaceId, fileName);
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.PUT)
                            .bucket(bucketName)
                            .object(objectKey)
                            .expiry(presignedExpirySeconds, TimeUnit.SECONDS)
                            .build());
        } catch (Exception e) {
            throw BusinessExceptions.aiServiceError("文件上传服务异常");
        }
    }

    public String generateDownloadUrl(String workspaceId, String filePath) {
        try {
            return minioClient.getPresignedObjectUrl(
                    GetPresignedObjectUrlArgs.builder()
                            .method(Method.GET)
                            .bucket(bucketName)
                            .object(filePath)
                            .expiry(presignedExpirySeconds, TimeUnit.SECONDS)
                            .build());
        } catch (Exception e) {
            throw BusinessExceptions.aiServiceError("文件下载服务异常");
        }
    }

    public byte[] downloadFileBytes(String objectKey) {
        try (InputStream stream = minioClient.getObject(
                GetObjectArgs.builder()
                        .bucket(bucketName)
                        .object(objectKey)
                        .build());
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8192];
            int bytesRead;
            while ((bytesRead = stream.read(buffer)) != -1) {
                baos.write(buffer, 0, bytesRead);
            }
            return baos.toByteArray();
        } catch (Exception e) {
            throw BusinessExceptions.aiServiceError("文件下载失败");
        }
    }

    public void deleteFile(String objectKey) {
        try {
            minioClient.removeObject(
                    RemoveObjectArgs.builder()
                            .bucket(bucketName)
                            .object(objectKey)
                            .build());
        } catch (Exception e) {
            throw BusinessExceptions.aiServiceError("文件删除失败");
        }
    }

    private String buildObjectKey(String workspaceId, String fileName) {
        String safeName = sanitizeFileName(fileName);
        String uuid = UUID.randomUUID().toString();
        return workspaceId + "/" + uuid + "_" + safeName;
    }

    private String sanitizeFileName(String fileName) {
        if (fileName == null) return "untitled";
        return fileName.replaceAll("[/\\\\]|\\.\\.", "_");
    }
}
