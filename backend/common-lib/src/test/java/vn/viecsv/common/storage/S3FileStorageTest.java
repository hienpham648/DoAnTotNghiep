package vn.viecsv.common.storage;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.ByteArrayInputStream;
import java.io.FileNotFoundException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.core.io.Resource;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CopyObjectRequest;
import software.amazon.awssdk.services.s3.model.DeleteObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectRequest;
import software.amazon.awssdk.services.s3.model.HeadObjectResponse;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import software.amazon.awssdk.services.s3.model.S3Exception;

/** Kho file trên S3: khóa, tiền tố, tải lên, sao chép, xóa và cách báo file không có. S3 được giả lập bằng Mockito. */
class S3FileStorageTest {

    private S3Client s3;
    private S3FileStorage storage;

    @BeforeEach
    void setUp() {
        s3 = mock(S3Client.class);
        storage = new S3FileStorage(s3, "viecsv-files", "uploads");
    }

    @Test
    void khoaCoTienToVaLuonCoDauGachCuoi() {
        assertThat(storage.objectKey("identity/cv/1/a.pdf")).isEqualTo("uploads/identity/cv/1/a.pdf");
        assertThat(new S3FileStorage(s3, "b", "/abc//").objectKey("x")).isEqualTo("abc/x");
        assertThat(new S3FileStorage(s3, "b", "").objectKey("x")).isEqualTo("x");
        assertThat(new S3FileStorage(s3, "b", null).objectKey("x")).isEqualTo("x");
    }

    @Test
    void tuChoiKhoaTroRaNgoaiTienTo() {
        // Không cho khóa như "../backups/..." chọc ra ngoài thư mục file của hệ thống
        for (String bad : new String[]{"../backups/viecsv.dump", "a/../../b", "/etc/passwd", "a\\b", "", "  ", null}) {
            assertThatThrownBy(() -> storage.objectKey(bad)).as("khóa %s", bad).isInstanceOf(IllegalArgumentException.class);
        }
        // Tên có hai dấu chấm nhưng không phải đoạn ".." thì hợp lệ
        assertThat(storage.objectKey("a/b..c.pdf")).isEqualTo("uploads/a/b..c.pdf");
    }

    @Test
    void thieuBucketThiBaoLoiRoNgayLucKhoiDong() {
        assertThatThrownBy(() -> new S3FileStorage(s3, " ", "uploads")).isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("S3_BUCKET");
    }

    @Test
    void saveGuiDungNoiDungLenDungKhoa() throws Exception {
        storage.save("identity/avatar/9/x.png", new ByteArrayInputStream("noi dung".getBytes(StandardCharsets.UTF_8)));
        ArgumentCaptor<PutObjectRequest> req = ArgumentCaptor.forClass(PutObjectRequest.class);
        ArgumentCaptor<RequestBody> body = ArgumentCaptor.forClass(RequestBody.class);
        verify(s3).putObject(req.capture(), body.capture());
        assertThat(req.getValue().bucket()).isEqualTo("viecsv-files");
        assertThat(req.getValue().key()).isEqualTo("uploads/identity/avatar/9/x.png");
        assertThat(new String(body.getValue().contentStreamProvider().newStream().readAllBytes(), StandardCharsets.UTF_8))
                .isEqualTo("noi dung");
    }

    @Test
    void deleteXoaDungKhoa() {
        storage.delete("a/b.pdf");
        ArgumentCaptor<DeleteObjectRequest> req = ArgumentCaptor.forClass(DeleteObjectRequest.class);
        verify(s3).deleteObject(req.capture());
        assertThat(req.getValue().key()).isEqualTo("uploads/a/b.pdf");
    }

    @Test
    void copySaoChepNgayTrongS3() {
        storage.copy("identity/cv/1/a.pdf", "recruitment/cv/5/b.pdf");
        ArgumentCaptor<CopyObjectRequest> req = ArgumentCaptor.forClass(CopyObjectRequest.class);
        verify(s3).copyObject(req.capture());
        assertThat(req.getValue().sourceKey()).isEqualTo("uploads/identity/cv/1/a.pdf");
        assertThat(req.getValue().destinationKey()).isEqualTo("uploads/recruitment/cv/5/b.pdf");
        assertThat(req.getValue().sourceBucket()).isEqualTo(req.getValue().destinationBucket());
    }

    @Test
    void fileCoThiExistsVaDoDaiDungVaChiHoiS3MotLan() throws Exception {
        when(s3.headObject(any(HeadObjectRequest.class)))
                .thenReturn(HeadObjectResponse.builder().contentLength(1234L).lastModified(Instant.ofEpochMilli(1_700_000_000_000L)).build());
        Resource r = storage.load("a/b.pdf");
        assertThat(r.exists()).isTrue();
        assertThat(r.contentLength()).isEqualTo(1234L);
        assertThat(r.lastModified()).isEqualTo(1_700_000_000_000L);
        assertThat(r.getFilename()).isEqualTo("b.pdf");
        verify(s3, times(1)).headObject(any(HeadObjectRequest.class)); // hỏi nhiều thuộc tính vẫn chỉ một lần HEAD
    }

    @Test
    void khongCoFileThiExistsLaFalseVaDocThiBaoKhongTimThay() {
        when(s3.headObject(any(HeadObjectRequest.class))).thenThrow(NoSuchKeyException.builder().build());
        when(s3.getObject(any(GetObjectRequest.class))).thenThrow(NoSuchKeyException.builder().build());
        Resource r = storage.load("khong/co.pdf");
        assertThat(r.exists()).isFalse();
        assertThatThrownBy(r::contentLength).isInstanceOf(FileNotFoundException.class);
        assertThatThrownBy(r::getInputStream).isInstanceOf(FileNotFoundException.class);
    }

    @Test
    void headKhongTimThayCuaS3LaMa404() {
        // HEAD không có thân phản hồi nên S3 báo "không có file" bằng mã 404 chung chung, không phải NoSuchKey
        when(s3.headObject(any(HeadObjectRequest.class))).thenThrow(S3Exception.builder().statusCode(404).build());
        assertThat(storage.load("khong/co.pdf").exists()).isFalse();
    }

    @Test
    void loiKhacCuaS3KhongBiNuotThanhKhongCoFile() {
        // Thiếu quyền (403) hay S3 lỗi (500) mà bị coi là "không có file" thì sẽ trả hình mặc định / báo sai âm thầm
        when(s3.headObject(any(HeadObjectRequest.class))).thenThrow(S3Exception.builder().statusCode(403).build());
        assertThatThrownBy(() -> storage.load("a/b.pdf").exists()).isInstanceOf(S3Exception.class);
    }

    @Test
    void taoResourceChuaGoiS3() {
        storage.load("a/b.pdf");
        verify(s3, times(0)).headObject(any(HeadObjectRequest.class));
    }
}
