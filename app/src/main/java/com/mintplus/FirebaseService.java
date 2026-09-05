package com.mintplus;

import androidx.annotation.NonNull;

import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import com.mintplus.di.modules.PreferenceManager;

public class FirebaseService extends FirebaseMessagingService {

    @Override
    public void onNewToken(@NonNull String s) {
        super.onNewToken(s);
        PreferenceManager.getPrefInstance(this).saveDeviceToken(s);
        System.out.println("GET_________NEW______TOKEN_______" + s);
    }

    @Override
    public void onMessageReceived(@NonNull RemoteMessage remoteMessage) {
        super.onMessageReceived(remoteMessage);
        if (remoteMessage != null) {
            if (remoteMessage.getData() != null) {
                System.out.println("GET________" + remoteMessage.getData().toString());
            }
        }
    }
}