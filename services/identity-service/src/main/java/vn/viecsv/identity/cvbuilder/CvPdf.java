package vn.viecsv.identity.cvbuilder;

import com.openhtmltopdf.outputdevice.helper.BaseRendererBuilder.FontStyle;
import com.openhtmltopdf.pdfboxout.PdfRendererBuilder;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import vn.viecsv.common.ApiException;

/**
 * Đổi HTML của CV thành file PDF bằng OpenHTMLtoPDF, nhúng phông Be Vietnam Pro (giấy phép SIL OFL, nằm trong
 * resources/fonts) để chữ tiếng Việt có dấu hiện đúng trên mọi máy. Chỉ nhúng các chữ có dùng nên file nhỏ.
 */
@Component
public class CvPdf {

    private static final String FAMILY = "Be Vietnam Pro";

    public byte[] render(String html) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            PdfRendererBuilder builder = new PdfRendererBuilder();
            builder.useFastMode();
            font(builder, "BeVietnamPro-Regular.ttf", 400, FontStyle.NORMAL);
            font(builder, "BeVietnamPro-Bold.ttf", 700, FontStyle.NORMAL);
            font(builder, "BeVietnamPro-Italic.ttf", 400, FontStyle.ITALIC);
            builder.withHtmlContent(html, null);
            builder.toStream(out);
            builder.run();
            return out.toByteArray();
        } catch (IOException | RuntimeException e) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Không tạo được file PDF, vui lòng thử lại.");
        }
    }

    private static void font(PdfRendererBuilder builder, String file, int weight, FontStyle style) {
        builder.useFont(() -> CvPdf.class.getResourceAsStream("/fonts/" + file), FAMILY, weight, style, true);
    }
}
