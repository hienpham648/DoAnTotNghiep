package vn.viecsv.identity.profile;

import jakarta.validation.Constraint;
import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;
import jakarta.validation.Payload;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;
import vn.viecsv.common.PhoneNumbers;

/**
 * Số điện thoại theo quy tắc của PhoneNumbers. Chuỗi trống được bỏ qua (ô không bắt buộc),
 * ô bắt buộc thì ghép thêm @NotBlank.
 */
@Target({ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT})
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = ValidPhone.Validator.class)
public @interface ValidPhone {

    String message() default "Số điện thoại không hợp lệ. Số Việt Nam gồm 10 số bắt đầu bằng 0, số nước ngoài ghi dạng +mã nước, ví dụ +65 9123 4567.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};

    class Validator implements ConstraintValidator<ValidPhone, String> {
        @Override
        public boolean isValid(String value, ConstraintValidatorContext context) {
            return value == null || value.isBlank() || PhoneNumbers.isValid(value);
        }
    }
}
