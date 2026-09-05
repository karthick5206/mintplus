package com.mintplus.di.utility;

import android.app.Activity;
import android.content.Context;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.graphics.Paint;
import android.location.LocationManager;
import android.text.TextUtils;
import android.view.View;
import android.view.WindowManager;
import android.view.inputmethod.InputMethodManager;
import android.widget.ProgressBar;
import android.widget.RelativeLayout;
import android.widget.TextView;

import androidx.appcompat.widget.AppCompatTextView;
import androidx.core.location.LocationManagerCompat;

import com.google.android.material.snackbar.Snackbar;
import com.mintplus.data.network.response.ServerMsg;

public class Utils {

    public static boolean isLocationEnabled(Context context) {
        LocationManager locationManager = (LocationManager) context.getSystemService(Context.LOCATION_SERVICE);
        return LocationManagerCompat.isLocationEnabled(locationManager);
    }

    public static void dismissKeyboard(Activity activity) {
        InputMethodManager imm = (InputMethodManager) activity.getSystemService(Context.INPUT_METHOD_SERVICE);
        if (activity.getCurrentFocus() != null)
            imm.hideSoftInputFromWindow(activity.getCurrentFocus().getWindowToken(), 0);
    }

    public static boolean isSuccess(ServerMsg serverMsg) {
        return serverMsg.Msg.equalsIgnoreCase("SUCCESS");
    }

    public static boolean isEmpty(String adata) {
        return TextUtils.isEmpty(adata);
    }

    public static void underlineText(AppCompatTextView textView) {
        textView.setPaintFlags(textView.getPaintFlags() | Paint.UNDERLINE_TEXT_FLAG);
    }

    public static void blockUI(Activity activity, ProgressBar pbMain) {
        pbMain.setVisibility(View.VISIBLE);
        activity.getWindow().setFlags(
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE,
                WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE
        );
    }

    public static void unBlockUI(Activity activity, ProgressBar pbMain) {
        pbMain.setVisibility(View.GONE);
        activity.getWindow().clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE);
    }

    public static void ShowSnackbar(String aMsg, View aParentLayout) {
        Snackbar.make(aParentLayout.getRootView(), aMsg, Snackbar.LENGTH_LONG).show();
    }

    public static String GetAppVersion(Context aContext){
        String aVersioncode = null;
        try {
            PackageManager manager = aContext.getPackageManager();
            PackageInfo info = manager.getPackageInfo(aContext.getPackageName(), 0);
            aVersioncode = info.versionName;
        } catch (PackageManager.NameNotFoundException e) {
            e.printStackTrace();
        }
        return aVersioncode;
    }

}