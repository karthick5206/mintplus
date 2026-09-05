package com.mintplus.view.SignSignup;

import android.os.Bundle;
import android.text.Html;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;

import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.LoginRequest;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.database.MintDatabase;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;
import com.scottyab.showhidepasswordedittext.ShowHidePasswordEditText;

import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class SigninFragment extends Fragment implements Forgotpasswordbottomsheet.OnForgotpasswordListener {

    @BindView(R.id.container)
    RelativeLayout mParentLayout;

    @BindViews({R.id.usernameedt})
    List<AppCompatEditText> mEditextViews;
    @BindViews({R.id.passwordedt})
    List<ShowHidePasswordEditText> mPassEditextViews;
    @BindViews({R.id.forgotpassword, R.id.loginbtn, R.id.signupoption})
    List<AppCompatTextView> mAppTextViews;

    private KProgressHUD mKProgressHUD;
    private ConnexionViewModel mConnexionViewModel;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_login, container, false);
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
        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
//        mEditextViews.get(0).setText("8220393039");
//        mPassEditextViews.get(0).setText("qwertyu");
        String aSignupLabel = "Don't have an account? " + "<u>" + "Signup" + "</u>";
        mAppTextViews.get(2).setText(Html.fromHtml(aSignupLabel));
        ListenForData();
    }

    private void ListenForData() {
        mConnexionViewModel.LoginreturnLiveData.observe(getViewLifecycleOwner(), loginResponse -> {
            if (Utils.isSuccess(loginResponse.ServerMsg)) {
                mKProgressHUD.dismiss();
                if (loginResponse.CustomerData != null) {
                    if (loginResponse.CustomerData.IsOTPVerified.equalsIgnoreCase("Y")) {
                        AppConstants.mFavouritesID.clear();
                        PreferenceManager.getPrefInstance(getActivity()).saveCustomerData(new Gson().toJson(loginResponse.CustomerData));
                        PreferenceManager.getPrefInstance(getActivity()).saveOrderStatusData(new Gson().toJson(loginResponse.OrderStatus));
                        MintDatabase mMintDatabase = MintDatabase.getInstance(getContext());
                        mMintDatabase.mCartDao().DeleteCartProduct();
                        PreferenceManager.getPrefInstance(getActivity()).saveLoggedUser(true);
                        Navigation.findNavController(getView()).navigate(R.id.action_SigninFragment_to_HomeFragment);
                    } else {
                        Bundle aBundle = new Bundle();
                        aBundle.putString("CustomerSK", String.valueOf(loginResponse.CustomerData.CustomerSK));
                        aBundle.putString("OTP", loginResponse.CustomerData.OTP);
                        aBundle.putString("Mobile", loginResponse.CustomerData.Mobile);
                        aBundle.putString("Email", loginResponse.CustomerData.Email);
                        aBundle.putString("Screen", "Login");
                        Navigation.findNavController(getView()).navigate(R.id.action_SigninFragment_to_OTPFragment, aBundle);
                    }
                }
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(loginResponse.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }

    @OnClick({R.id.signupoption, R.id.loginbtn, R.id.forgotpassword})
    public void onClick(View aView) {
        switch (aView.getId()) {
            case R.id.signupoption:
                Navigation.findNavController(getView()).navigate(R.id.action_SigninFragment_to_SignupFragment);
                break;
            case R.id.loginbtn:
                if (isFieldValidation()) {
                    mKProgressHUD.show();
                    LoginRequest aRequest = new LoginRequest(mEditextViews.get(0).getText().toString(), mPassEditextViews.get(0).getText().toString(), "Android", PreferenceManager.getPrefInstance(getActivity()).getDeviceToken(), Utils.GetAppVersion(getContext()));
                    Log.e("req", new Gson().toJson(aRequest));
                    mConnexionViewModel.getLoginReturn(aRequest);
                }
                break;
            case R.id.forgotpassword:
                Forgotpasswordbottomsheet aForgotpasswordbottomsheet =
                        Forgotpasswordbottomsheet.newInstance();
                aForgotpasswordbottomsheet.show(getChildFragmentManager(),
                        "ActionBottomDialog");
                break;
        }
    }

    private boolean isFieldValidation() {
        if (Utils.isEmpty(mEditextViews.get(0).getText().toString())) {
            Utils.ShowSnackbar("Please enter Mobile number", mParentLayout);
            return false;
        } else if (Utils.isEmpty(mPassEditextViews.get(0).getText().toString())) {
            Utils.ShowSnackbar("Please enter password", mParentLayout);
            return false;
        }
        return true;
    }

    @Override
    public void OnPasswordReset(String aRequest) {

    }
}