package com.mintplus.data.preference;


import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.network.response.CustomerData;
import com.mintplus.data.network.response.OrderStatus;
import com.mintplus.data.network.response.ShopConfig;

public interface IPreferenceManager {

    void saveDeviceToken(String deviceToken);

    String getDeviceToken();


    void saveCustomerData(String aGson);

    CustomerData getCustomerData();

    void saveShopConfigData(String aGson);

    ShopConfig getShopConfigData();

    void saveCustomeraddress(String aGson);

    AddressList getCustomeraddress();

    void saveOrderStatusData(String aGson);

    OrderStatus getOrderStatusData();

    void saveLoggedUser(boolean IsLoggedin);

    boolean IsLoggedUser();

}
