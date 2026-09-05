package com.mintplus.di.modules;

import android.content.Context;
import android.content.SharedPreferences;

import com.google.gson.Gson;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.network.response.CustomerData;
import com.mintplus.data.network.response.OrderStatus;
import com.mintplus.data.network.response.ShopConfig;
import com.mintplus.data.preference.IPreferenceManager;

import javax.inject.Singleton;

import dagger.Module;
import dagger.Provides;
import dagger.hilt.InstallIn;
import dagger.hilt.android.qualifiers.ApplicationContext;
import dagger.hilt.components.SingletonComponent;

import static com.mintplus.di.utility.Constants.ADDRESSDATA;
import static com.mintplus.di.utility.Constants.CUSTOMERDATA;
import static com.mintplus.di.utility.Constants.DEVICE_TOKEN;
import static com.mintplus.di.utility.Constants.ISLOGGEDIN;
import static com.mintplus.di.utility.Constants.ORDERSTATUS;
import static com.mintplus.di.utility.Constants.SHARED_PREFS;
import static com.mintplus.di.utility.Constants.SHOPCONFIG;


@Module
@InstallIn(SingletonComponent.class)
public class PreferenceManager implements IPreferenceManager {

    SharedPreferences pref;

    public PreferenceManager(Context context) {
        pref = context.getSharedPreferences(SHARED_PREFS, Context.MODE_PRIVATE);
    }

    @Provides
    @Singleton
    public static IPreferenceManager getPrefInstance(@ApplicationContext Context context) {
      //  return null;
        return new PreferenceManager(context);
    }

    @Override
    public void saveDeviceToken(String deviceToken) {
        pref.edit().putString(DEVICE_TOKEN, deviceToken).apply();
    }

    @Override
    public String getDeviceToken() {
        return pref.getString(DEVICE_TOKEN, "");
    }


    @Override
    public void saveCustomerData(String aGson) {
        pref.edit().putString(CUSTOMERDATA, aGson).apply();
    }

    @Override
    public CustomerData getCustomerData() {
        return new Gson().fromJson(pref.getString(CUSTOMERDATA, ""), CustomerData.class);
    }

    @Override
    public void saveShopConfigData(String aGson) {
        pref.edit().putString(SHOPCONFIG, aGson).apply();
    }

    @Override
    public ShopConfig getShopConfigData() {
        return new Gson().fromJson(pref.getString(SHOPCONFIG, ""), ShopConfig.class);
    }

    @Override
    public void saveCustomeraddress(String aGson) {
        pref.edit().putString(ADDRESSDATA, aGson).apply();
    }

    @Override
    public AddressList getCustomeraddress() {
        return new Gson().fromJson(pref.getString(ADDRESSDATA, ""), AddressList.class);
    }

    @Override
    public void saveOrderStatusData(String aGson) {
        pref.edit().putString(ORDERSTATUS, aGson).apply();
    }

    @Override
    public OrderStatus getOrderStatusData() {
        return new Gson().fromJson(pref.getString(ORDERSTATUS, ""), OrderStatus.class);
    }

    public void saveLoggedUser(boolean IsLoggedin) {
        pref.edit().putBoolean(ISLOGGEDIN, IsLoggedin).apply();
    }

    public boolean IsLoggedUser() {
        return pref.getBoolean(ISLOGGEDIN, false);
    }


}
