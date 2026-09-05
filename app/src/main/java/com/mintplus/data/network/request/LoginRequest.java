package com.mintplus.data.network.request;

public class LoginRequest {

    private String user_name;
    private String user_password;
    private String AppVersion;
    public String devicetype;
    public String devicetoken;

    public LoginRequest(String user_name, String user_password, String devicetype, String devicetoken,String AppVersion) {
        this.user_name = user_name;
        this.user_password = user_password;
        this.devicetype = devicetype;
        this.devicetoken = devicetoken;
        this.AppVersion = AppVersion;
    }





}
