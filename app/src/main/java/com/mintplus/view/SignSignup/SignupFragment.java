package com.mintplus.view.SignSignup;

import android.net.Uri;
import android.os.Bundle;
import android.text.Html;
import android.text.TextUtils;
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

import com.google.firebase.dynamiclinks.FirebaseDynamicLinks;
import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.SignupRequest;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.Utils;

import butterknife.BindView;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class SignupFragment extends Fragment {


    @BindView(R.id.nameedt)
    AppCompatEditText mNameEdt;
    @BindView(R.id.gstin)
    AppCompatEditText mGSTINEdt;
    @BindView(R.id.emailedt)
    AppCompatEditText mEmilidEdt;
    @BindView(R.id.mobiledt)
    AppCompatEditText mMobileEdt;
    @BindView(R.id.usernameedt)
    AppCompatEditText mUsernameEdt;
    @BindView(R.id.passwordedt)
    AppCompatEditText mPasswordEdt;
    @BindView(R.id.referralcode)
    AppCompatEditText mReferralcodeEdt;
    @BindView(R.id.signupbtn)
    AppCompatTextView mSignupBtn;
    @BindView(R.id.signinoption)
    AppCompatTextView mSigninBtn;
    @BindView(R.id.parentlayout)
    public RelativeLayout mParentLayout;

    private KProgressHUD mKProgressHUD;
    private ConnexionViewModel mConnexionViewModel;
    private String mReferralCode=null;

    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_signup, container, false);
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

        FirebaseDynamicLinks.getInstance()
                .getDynamicLink(getActivity().getIntent())
                .addOnSuccessListener(getActivity(), pendingDynamicLinkData -> {
                    Uri deepLink = null;
                    if (pendingDynamicLinkData != null) {
                        deepLink = pendingDynamicLinkData.getLink();
                    }
                    if (deepLink != null) {
                        String referrerUid = deepLink.getQueryParameter("invitedby");
                        if (!TextUtils.isEmpty(referrerUid)) {
                            mReferralCode = referrerUid;
                            mReferralcodeEdt.setText(mReferralCode);
                        }
                    }
                });

        mKProgressHUD = KProgressHUD.create(getActivity())
                .setStyle(KProgressHUD.Style.SPIN_INDETERMINATE)
                .setCancellable(true)
                .setAnimationSpeed(2)
                .setDimAmount(0.5f);
        String aSiginLabel = "Already have an account? " + "<u>" + "Login" + "</u>";
        mSigninBtn.setText(Html.fromHtml(aSiginLabel));
        listenForData();

      /*  mNameEdt.setText("Ramsakthi");
        mEmilidEdt.setText("ramsakthi.d@gmail.com");
        mMobileEdt.setText("8220393039");
        mUsernameEdt.setText("sakthi1291");
        mPasswordEdt.setText("qwerty");*/

    }

    private void listenForData() {
        mConnexionViewModel.RegistrationLiveData.observe(getViewLifecycleOwner(), aSignupresponse -> {
            if (Utils.isSuccess(aSignupresponse.ServerMsg)) {
                mKProgressHUD.dismiss();
                Bundle aBundle = new Bundle();
                aBundle.putString("CustomerSK", String.valueOf(aSignupresponse.CustomerData.CustomerSK));
                aBundle.putString("OTP", aSignupresponse.CustomerData.OTP);
                aBundle.putString("Mobile", aSignupresponse.CustomerData.Mobile);
                aBundle.putString("Email", aSignupresponse.CustomerData.Email);
                aBundle.putString("Screen","Login");
                Navigation.findNavController(getView()).navigate(R.id.action_SignupFragment_to_OTPFragment, aBundle);
            } else {
                mKProgressHUD.dismiss();
                Utils.ShowSnackbar(aSignupresponse.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }


    @OnClick(R.id.signupbtn)
    public void SignupOnclick() {
        if (isFieldValidation()) {
            mKProgressHUD.show();
          /*  Log.e("rwequest",new Gson().toJson(new SignupRequest(mGSTINEdt.getText().toString(),mNameEdt.getText().toString(), mEmilidEdt.getText().toString(), mMobileEdt.getText().toString(),
                    "Android", PreferenceManager.getPrefInstance(getActivity()).getDeviceToken(), mUsernameEdt.getText().toString(), mPasswordEdt.getText().toString(),mReferralcodeEdt.getText().toString())));*/
            mConnexionViewModel.getSignupdetails(new SignupRequest(mGSTINEdt.getText().toString(),mNameEdt.getText().toString(), mEmilidEdt.getText().toString(), mMobileEdt.getText().toString(),
                    "Android", PreferenceManager.getPrefInstance(getActivity()).getDeviceToken(), mUsernameEdt.getText().toString(), mPasswordEdt.getText().toString(),mReferralcodeEdt.getText().toString()));
        }
    }

    private boolean isFieldValidation() {
        if (Utils.isEmpty(mNameEdt.getText().toString())) {
            Utils.ShowSnackbar("Please enter name", mParentLayout);
            return false;
        } else if (Utils.isEmpty(mEmilidEdt.getText().toString())) {
            Utils.ShowSnackbar("Please enter Email-id", mParentLayout);
            return false;
        } else if (Utils.isEmpty(mMobileEdt.getText().toString())) {
            Utils.ShowSnackbar("Please enter Mobile number", mParentLayout);
            return false;
//        } else if (Utils.isEmpty(mUsernameEdt.getText().toString())) {
//            Utils.ShowSnackbar("Please enter Username", mParentLayout);
//            return false;
        } else if (Utils.isEmpty(mPasswordEdt.getText().toString())) {
            Utils.ShowSnackbar("Please enter Password", mParentLayout);
            return false;
        }
        return true;
    }


    @OnClick(R.id.signinoption)
    public void SigninOnclick() {
        Navigation.findNavController(getView()).navigate(R.id.action_SignupFragment_to_SigninFragment);
    }
}

