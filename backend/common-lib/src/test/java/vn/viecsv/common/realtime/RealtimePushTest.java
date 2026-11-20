package vn.viecsv.common.realtime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

import java.nio.charset.StandardCharsets;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/** Tín hiệu đẩy xuống web: đúng người, đúng nội dung, chỉ đi sau khi giao dịch ghi xong, lỗi không lan ra ngoài. */
class RealtimePushTest {

    private final SimpMessagingTemplate template = mock(SimpMessagingTemplate.class);
    private final RealtimePush push = new RealtimePush(template);

    @AfterEach
    void cleanup() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    @Test
    void jsonDungDinhDang() {
        assertThat(RealtimePush.toJson("chat:12", "unread:messages")).isEqualTo("{\"channels\":[\"chat:12\",\"unread:messages\"]}");
    }

    @Test
    void tuChoiTenKenhCoKyTuLa() {
        // Tên kênh được ghép thẳng vào JSON nên không cho nháy kép, khoảng trắng...
        assertThatThrownBy(() -> RealtimePush.toJson("a\"b")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> RealtimePush.toJson("a b")).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void ngoaiGiaoDichThiGuiNgayDungNguoiNhan() {
        push.push(7L, "chat:1");
        ArgumentCaptor<byte[]> body = ArgumentCaptor.forClass(byte[].class);
        verify(template).convertAndSendToUser(eq("7"), eq("/queue/events"), body.capture());
        assertThat(new String(body.getValue(), StandardCharsets.UTF_8)).isEqualTo("{\"channels\":[\"chat:1\"]}");
    }

    @Test
    void nhieuNguoiNhanKhongTrungLap() {
        push.push(java.util.Arrays.asList(1L, 2L, 2L, null), "list:chat");
        verify(template, times(2)).convertAndSendToUser(any(), eq("/queue/events"), any(byte[].class));
    }

    @Test
    void khongCoNguoiNhanHoacKhongCoKenhThiKhongGui() {
        push.push(List.<Long>of(), "chat:1");
        push.push(7L);
        verify(template, never()).convertAndSendToUser(any(), any(), any(byte[].class));
    }

    @Test
    void trongGiaoDichThiChoGhiXongMoiGui() {
        TransactionSynchronizationManager.initSynchronization();
        push.push(7L, "chat:1");
        // Chưa commit: chưa gửi, để web gọi lại API chắc chắn thấy dữ liệu mới
        verify(template, never()).convertAndSendToUser(any(), any(), any(byte[].class));
        TransactionSynchronizationManager.getSynchronizations().forEach(TransactionSynchronization::afterCommit);
        verify(template).convertAndSendToUser(eq("7"), eq("/queue/events"), any(byte[].class));
    }

    @Test
    void loiKhiGuiKhongLamHongViecDangXuLy() {
        doThrow(new IllegalStateException("kết nối đứt")).when(template).convertAndSendToUser(any(), any(), any(byte[].class));
        push.push(java.util.List.of(1L, 2L), "chat:1");
        // Vẫn thử người thứ hai, không ném lỗi
        verify(template, times(2)).convertAndSendToUser(any(), any(), any(byte[].class));
    }
}
