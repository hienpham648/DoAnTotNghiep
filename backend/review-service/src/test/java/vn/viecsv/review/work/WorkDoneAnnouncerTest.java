package vn.viecsv.review.work;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import vn.viecsv.common.events.EventPublisher;
import vn.viecsv.common.events.Topics;
import vn.viecsv.review.user.Company;
import vn.viecsv.review.user.Student;

/** Khi nào một lần làm việc được báo là hoàn thành (đơn ứng tuyển hiện "Đã hoàn thành"). */
class WorkDoneAnnouncerTest {

    private final Instant now = Instant.parse("2026-11-25T12:00:00Z");
    private EventPublisher publisher;
    private WorkRepository works;
    private WorkDoneAnnouncer announcer;

    @BeforeEach
    void setUp() {
        publisher = mock(EventPublisher.class);
        works = mock(WorkRepository.class);
        announcer = new WorkDoneAnnouncer(works, publisher);
    }

    private Work work() {
        return new Work(Work.APPLICATION, 77L, new Company(1L, "Công ty", now), new Student(2L, "Sinh viên", now),
                "Phục vụ", now.minus(Duration.ofDays(30)), now, "part_time");
    }

    @Test
    void haiBenDaXacNhanThiBaoHoanThanhMotLan() {
        Work w = work();
        w.confirmDone(true, now.minus(Duration.ofDays(1)));
        w.confirmDone(false, now.minus(Duration.ofHours(1)));
        announcer.announceIfDone(w, now);
        announcer.announceIfDone(w, now);
        verify(publisher, times(1)).publish(eq(Topics.REVIEW_WORK_DONE), eq("77"), any());
    }

    @Test
    void mocMotBenXacNhanVaConTrongHanThiChuaBao() {
        Work w = work();
        w.confirmDone(true, now.minus(Duration.ofDays(2)));
        announcer.announceIfDone(w, now);
        verify(publisher, never()).publish(any(), any(), any());
    }

    @Test
    void mocMotBenXacNhanVaBenKiaQuaHanThiBaoHoanThanh() {
        Work w = work();
        w.confirmDone(false, now.minus(Duration.ofDays(8)));
        announcer.announceIfDone(w, now);
        verify(publisher, times(1)).publish(eq(Topics.REVIEW_WORK_DONE), eq("77"), any());
    }

    @Test
    void boQuetBaoNhungLanQuaHanVaBoQuaLanChuaDenHan() {
        // sweep() dùng giờ thật, nên mốc thời gian của bài này cũng tính từ giờ thật (mốc cố định sẽ hỏng khi ngày trôi qua)
        Instant realNow = Instant.now();
        Work late = work();
        late.confirmDone(false, realNow.minus(Duration.ofDays(9)));
        Work early = work();
        early.confirmDone(true, realNow.minus(Duration.ofDays(1)));
        when(works.findUnannounced()).thenReturn(List.of(late, early));
        announcer.sweep();
        verify(publisher, times(1)).publish(eq(Topics.REVIEW_WORK_DONE), eq("77"), any());
    }
}
