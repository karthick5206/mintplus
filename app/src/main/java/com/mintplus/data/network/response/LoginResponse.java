package com.mintplus.data.network.response;

import com.google.gson.annotations.SerializedName;

import java.util.List;

public class LoginResponse {

    @SerializedName("ServerMsg")public ServerMsg ServerMsg;

    public CustomerData CustomerData;

    public OrderStatus OrderStatus;
    public Coupondetail Coupondetail;

    public List<AddressList> AddressList;
    public List<CouponList> CouponList;
    public List<UnCouponList> UnCouponList;

    public int Rewards;
    public int AddressCount;

    public String Version;
    public String Type;
    public String ForceUpdate;
    public String ForceLogout;
    public String GmapKey;

    public LoginResponse(ServerMsg aServerMsg){
        this.ServerMsg=aServerMsg;
    }
}
