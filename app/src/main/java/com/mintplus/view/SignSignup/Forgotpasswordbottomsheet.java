package com.mintplus.view.SignSignup;

import android.Manifest;
import android.content.Context;
import android.os.Bundle;
import android.os.Handler;
import android.text.Editable;
import android.text.TextUtils;
import android.text.TextWatcher;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;

import com.google.android.material.bottomsheet.BottomSheetDialogFragment;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.OTPRequest;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.Utils;
import com.tbruyelle.rxpermissions2.RxPermissions;

import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class Forgotpasswordbottomsheet extends BottomSheetDialogFragment implements View.OnClickListener {


    @BindViews({R.id.codeone, R.id.codetwo, R.id.codethree, R.id.codefour})
    List<AppCompatEditText> mCodeEdt;

    @BindView(R.id.hidelayout)
    AppCompatTextView aHideLayout;
    @BindView(R.id.continuebtn)
    AppCompatTextView aContinueBtn;
    @BindViews({R.id.passwordedt, R.id.cnfrmpasswordedt})
    List<AppCompatEditText> mPasswordEdt;


    private String mCustomerSK = null, mMobileno;
    private int mType = 0;
    private AppCompatEditText mMobileNoEdt;
    private RelativeLayout mParentLayout, mMobilenoView, mOTPView, mResetNowView;
    private OnForgotpasswordListener mOnForgotpasswordListener;
    private KProgressHUD mKProgressHUD;
    private ConnexionViewModel mConnexionViewModel;


    public static Forgotpasswordbottomsheet newInstance() {
        Forgotpasswordbottomsheet aForgotpasswordbottomsheet = new Forgotpasswordbottomsheet();
        return aForgotpasswordbottomsheet;
    }

    public interface OnForgotpasswordListener {
        void OnPasswordReset(String aRequest);
    }

    @Override
    public void onAttach(Context context) {
        super.onAttach(context);
        mOnForgotpasswordListener = (OnForgotpasswordListener) getParentFragment();
    }

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.bottomsheet_forgotpassword, container, false);
        mConnexionViewModel = new ViewModelProvider(this).get(ConnexionViewModel.class);
        ButterKnife.bind(this, aView);
        return aView;
    }

    @Override
    public void onViewCreated(@NonNull View view, @Nullable Bundle savedInstanceState) {
        super.onViewCreated(view, savedInstanceState);
        Variableinit();
    }

    private void Variableinit() {
        mType = 0;
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        mResetNowView = getView().findViewById(R.id.resetview);
        mOTPView = getView().findViewById(R.id.otpview);
        mMobilenoView = getView().findViewById(R.id.mobilenoview);
        mParentLayout = getView().findViewById(R.id.parentlayout);
        mMobileNoEdt = getView().findViewById(R.id.mobileedt);
        Utils.underlineText(aHideLayout);
        mOTPView.setVisibility(View.GONE);
        mResetNowView.setVisibility(View.GONE);
        aContinueBtn.setText("Continue");
        mCodeEdt.get(0).addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {

            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {

            }

            @Override
            public void afterTextChanged(Editable s) {
                if (!TextUtils.isEmpty(s.toString())) {
                    mCodeEdt.get(1).requestFocus();
                }
            }
        });
        mCodeEdt.get(1).addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {

            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {

            }

            @Override
            public void afterTextChanged(Editable s) {
                if (!TextUtils.isEmpty(s.toString())) {
                    mCodeEdt.get(2).requestFocus();
                }
            }
        });
        mCodeEdt.get(2).addTextChangedListener(new TextWatcher() {
            @Override
            public void beforeTextChanged(CharSequence s, int start, int count, int after) {

            }

            @Override
            public void onTextChanged(CharSequence s, int start, int before, int count) {

            }

            @Override
            public void afterTextChanged(Editable s) {
                if (!TextUtils.isEmpty(s.toString())) {
                    mCodeEdt.get(3).requestFocus();
                }
            }
        });


    }

    @OnClick({R.id.hidelayout, R.id.continuebtn})
    public void onClick(View v) {
        switch (v.getId()) {
            case R.id.hidelayout:
                dismiss();
                break;
            case R.id.continuebtn:
                if (mType == 0) {
                    if (Utils.isEmpty(mMobileNoEdt.getText().toString())) {
                        Utils.ShowSnackbar("Please enter Mobile number", mParentLayout);
                    } else {
                        mKProgressHUD.show();
                        mConnexionViewModel.OTPProcess(new OTPRequest("3", null, null, mMobileNoEdt.getText().toString()));
                        listenforData();
                    }
                } else if (mType == 1) {
                    String aOTPval = GetOTPData();
                    if (aOTPval.length() < 4)
                        Utils.ShowSnackbar("Please enter the OTP", mParentLayout);
                    else {
                        mKProgressHUD.show();
                        mConnexionViewModel.OTPProcess(new OTPRequest("2", mCustomerSK, aOTPval, mMobileno));
                    }
                } else if (mType == 2) {
                    if (Utils.isEmpty(mPasswordEdt.get(0).getText().toString())) {
                        Utils.ShowSnackbar("Please enter New Password", mParentLayout);
                    } else if (Utils.isEmpty(mPasswordEdt.get(1).getText().toString())) {
                        Utils.ShowSnackbar("Please enter Confirm Password", mParentLayout);
                    } else if (!mPasswordEdt.get(0).getText().toString().equalsIgnoreCase(mPasswordEdt.get(1).getText().toString())) {
                        Utils.ShowSnackbar("Password doesn't match!", mParentLayout);
                    } else {
                        mKProgressHUD.show();
                        mConnexionViewModel.OTPProcess(new OTPRequest("5", mCustomerSK, null, mPasswordEdt.get(1).getText().toString()));

                    }
                }
                break;
        }
    }

    private String GetOTPData() {
        String aOTPval = null;
        if (Utils.isEmpty(mCodeEdt.get(3).getText().toString()))
            return "Please Enter OTP";
        else if (Utils.isEmpty(mCodeEdt.get(2).getText().toString()))
            return "Please Enter OTP";
        else if (Utils.isEmpty(mCodeEdt.get(1).getText().toString()))
            return "Please Enter OTP";
        else if (Utils.isEmpty(mCodeEdt.get(0).getText().toString()))
            return "Please Enter OTP";
        else {
            aOTPval = mCodeEdt.get(0).getText().toString() + mCodeEdt.get(1).getText().toString() + mCodeEdt.get(2).getText().toString() + mCodeEdt.get(3).getText().toString();
        }
        return aOTPval;
    }

    private void listenforData() {
        mConnexionViewModel.OTPProcessLiveData.observe(getViewLifecycleOwner(), aOTPresponse -> {
            mKProgressHUD.dismiss();
            if (Utils.isSuccess(aOTPresponse.ServerMsg)) {
                if (aOTPresponse.Type == 4) {
                    Utils.ShowSnackbar(aOTPresponse.ServerMsg.DisplayMsg, mParentLayout);
                } else if (aOTPresponse.Type == 3) {
                    if (mType == 0) {
                        mType = 1;
                        mCustomerSK = aOTPresponse.CustomerData.CustomerSK;
                        mMobilenoView.setVisibility(View.GONE);
                        mOTPView.setVisibility(View.VISIBLE);
                        String aEmail = aOTPresponse.CustomerData.Email;
                        aEmail = aEmail.replaceAll("(?<=.{3}).(?=.*@)", "*");
                        mMobileno = aOTPresponse.CustomerData.Mobile;
                        String aMobileno = aOTPresponse.CustomerData.Mobile.substring(aOTPresponse.CustomerData.Mobile.length() - 4);
                        aContinueBtn.setText("Verify");
                        Utils.ShowSnackbar("OTP sent to Mobile no Ending with XXXX" + aMobileno + " and Email id " + aEmail, mParentLayout);
                    }
                } else if (aOTPresponse.Type == 2) {
                    if (mType == 1) {
                        mType = 2;
                        mMobilenoView.setVisibility(View.GONE);
                        mOTPView.setVisibility(View.GONE);
                        mResetNowView.setVisibility(View.VISIBLE);
                        aContinueBtn.setText("Reset Password");
                    }
                } else {
                    Utils.ShowSnackbar(aOTPresponse.ServerMsg.DisplayMsg, mParentLayout);
                    new Handler().postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            dismiss();
                        }
                    }, 2000);
                }
            } else {
                Utils.ShowSnackbar(aOTPresponse.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }
}