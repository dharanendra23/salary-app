package com.salaryapp.notification;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.Notification;
import org.springframework.stereotype.Service;

@Service
public class NotificationService {

    public void notifyAdminsSalaryCalculated(int year, int month) {
        try {
            Message message = Message.builder()
                    .setTopic("admins")
                    .setNotification(Notification.builder()
                            .setTitle("Salary calculated")
                            .setBody("Salary calculation completed for " + year + "-" + String.format("%02d", month))
                            .build())
                    .putData("screen", "salarySummary")
                    .putData("year", String.valueOf(year))
                    .putData("month", String.valueOf(month))
                    .build();
            FirebaseMessaging.getInstance().send(message);
        } catch (Exception ignored) {
        }
    }
}
