package com.mintplus.data.network.request;

public class SignupRequest {

    public String name;
    public String email;
    public String mobileno;
    public String devicetype;
    public String devicetoken;
    public String username;
    public String password;
    public String referralcode;
    public String GSTIN;

    public SignupRequest(String GSTIN,String name, String email, String mobileno, String devicetype, String devicetoken, String username, String password,String referralcode) {
        this.GSTIN = GSTIN;
        this.name = name;
        this.email = email;
        this.mobileno = mobileno;
        this.devicetype = devicetype;
        this.devicetoken = devicetoken;
        this.username = username;
        this.password = password;
        this.referralcode = referralcode;
    }
}
