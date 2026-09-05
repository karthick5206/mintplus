package com.mintplus.data.network.request;

public class OTPRequest {
    private String Type;

    private String CustomerSK;

    private String OTP;

    private String Mobile;

    public OTPRequest(String type, String customerSK, String OTP, String mobile) {
        Type = type;
        CustomerSK = customerSK;
        this.OTP = OTP;
        Mobile = mobile;
    }
}
