package com.contractscan.service.datamasking;

import java.util.regex.Pattern;

import org.springframework.stereotype.Component;

/**
 * Detects and masks PII (Personally Identifiable Information)
 * and sensitive data in contract text using regex patterns.
 */
@Component
public class DataMaskingService {

    private static final Pattern PHONE = Pattern.compile("\\b1[3-9]\\d{9}\\b");
    private static final Pattern ID_CARD = Pattern.compile("\\b\\d{17}[\\dXx]\\b");
    private static final Pattern EMAIL = Pattern.compile("\\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}\\b");
    private static final Pattern AMOUNT = Pattern.compile("\\d+(?:\\.\\d{1,2})?\\s*(?:元|万元|美元|USD|CNY|人民币)");
    private static final Pattern BANK_ACCOUNT = Pattern.compile("\\b\\d{16,19}\\b");
    private static final Pattern CHINESE_NAME = Pattern.compile(
            "(?:甲方|乙方|丙方|卖方|买方|出租方|承租方|发包方|承包方|借款人|贷款人)?[：:]\\s*([\\u4e00-\\u9fa5]{2,4})\\b"
    );

    public String mask(String text) {
        if (text == null || text.isBlank()) return text;

        String result = text;
        result = PHONE.matcher(result).replaceAll("[电话]");
        result = ID_CARD.matcher(result).replaceAll("[身份证号]");
        result = EMAIL.matcher(result).replaceAll("[邮箱]");
        result = AMOUNT.matcher(result).replaceAll("[金额]");
        result = BANK_ACCOUNT.matcher(result).replaceAll("[银行账号]");
        result = CHINESE_NAME.matcher(result).replaceAll("$1[姓名]");
        return result;
    }

    public boolean containsPII(String text) {
        if (text == null || text.isBlank()) return false;
        return PHONE.matcher(text).find()
                || ID_CARD.matcher(text).find()
                || EMAIL.matcher(text).find()
                || AMOUNT.matcher(text).find()
                || BANK_ACCOUNT.matcher(text).find();
    }
}
