package com.mintplus.view.SignSignup;

import android.graphics.Color;
import android.os.Bundle;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.RelativeLayout;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.widget.AppCompatEditText;
import androidx.appcompat.widget.AppCompatImageView;
import androidx.appcompat.widget.AppCompatTextView;
import androidx.fragment.app.Fragment;
import androidx.lifecycle.ViewModelProvider;
import androidx.navigation.Navigation;

import com.google.gson.Gson;
import com.kaopiz.kprogresshud.KProgressHUD;
import com.mintplus.R;
import com.mintplus.data.network.request.OTPRequest;
import com.mintplus.data.network.response.AddressList;
import com.mintplus.data.viewmodel.ConnexionViewModel;
import com.mintplus.di.modules.PreferenceManager;
import com.mintplus.di.utility.AppConstants;
import com.mintplus.di.utility.Utils;

import java.util.List;

import butterknife.BindView;
import butterknife.BindViews;
import butterknife.ButterKnife;
import butterknife.OnClick;
import dagger.hilt.android.AndroidEntryPoint;

@AndroidEntryPoint
public class OTPFragment extends Fragment implements View.OnClickListener {


    @BindViews({R.id.labelone, R.id.labeltwo, R.id.labelthree, R.id.labelfour, R.id.labelfive, R.id.labelsix, R.id.labelseven, R.id.labeleight, R.id.labelnine, R.id.labelzero, R.id.resendcode})
    List<AppCompatTextView> mNumberEdt;
    @BindViews({R.id.codeone, R.id.codetwo, R.id.codethree, R.id.codefour})
    List<AppCompatEditText> mCodeEdt;
    @BindViews({R.id.labeldelete, R.id.labelok})
    List<AppCompatImageView> mClickBtn;
    @BindView(R.id.parentlayout)
    RelativeLayout mParentLayout;

    private KProgressHUD mKProgressHUD;
    private ConnexionViewModel mConnexionViewModel;


    @Nullable
    @Override
    public View onCreateView(@NonNull LayoutInflater inflater, @Nullable ViewGroup container, @Nullable Bundle savedInstanceState) {
        View aView = inflater.inflate(R.layout.fragment_otp, container, false);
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
        if (getArguments()!=null) {
            if (getArguments().getString("Screen").equalsIgnoreCase("Login")) {
                String aEmail=getArguments().getString("Email");
                aEmail=aEmail.replaceAll("(?<=.{3}).(?=.*@)", "*");
                String aMobile=getArguments().getString("Mobile");
                aMobile=aMobile.substring(aMobile.length()-4);
                Utils.ShowSnackbar("OTP sent to Mobile no Ending with XXXX"+aMobile +" and Email id "+aEmail, mParentLayout);
            }
        }
       /* mCodeEdt.get(0).setText(getArguments().getString("OTP").substring(0,1));
        mCodeEdt.get(1).setText(getArguments().getString("OTP").substring(1,2));
        mCodeEdt.get(2).setText(getArguments().getString("OTP").substring(2,3));
        mCodeEdt.get(3).setText(getArguments().getString("OTP").substring(3,4));*/
        listenFordata();
    }

    private void listenFordata() {
        Utils.underlineText(mNumberEdt.get(10));
        mConnexionViewModel.OTPProcessLiveData.observe(getViewLifecycleOwner(), aOTPresponse -> {
            mKProgressHUD.dismiss();
            if (Utils.isSuccess(aOTPresponse.ServerMsg)) {
                if (aOTPresponse.Type == 2) {
                    AppConstants.mFavouritesID.clear();
                    PreferenceManager.getPrefInstance(getActivity()).saveLoggedUser(true);
                    PreferenceManager.getPrefInstance(getActivity()).saveCustomerData(new Gson().toJson(aOTPresponse.CustomerData));
                    Navigation.findNavController(getView()).navigate(R.id.action_OTPFragment_to_HomeFragment);

                } else {
                    mCodeEdt.get(0).setText("");
                    mCodeEdt.get(1).setText("");
                    mCodeEdt.get(2).setText("");
                    mCodeEdt.get(3).setText("");
                    Utils.ShowSnackbar(aOTPresponse.ServerMsg.DisplayMsg, mParentLayout);
                }

            } else {
                Utils.ShowSnackbar(aOTPresponse.ServerMsg.DisplayMsg, mParentLayout);
            }
        });
    }


    @OnClick({R.id.labeldelete, R.id.labelone, R.id.labeltwo, R.id.labelthree, R.id.labelfour, R.id.labelfive, R.id.labelsix, R.id.labelseven, R.id.labeleight, R.id.labelnine, R.id.labelzero, R.id.resendcode, R.id.labelok})
    public void onClick(View aView) {
        switch (aView.getId()) {

            case R.id.resendcode:
                mKProgressHUD.show();
                mConnexionViewModel.OTPProcess(new OTPRequest("1", getArguments().getString("CustomerSK"), null, getArguments().getString("Mobile")));
                break;
            case R.id.labeldelete:
                if (!Utils.isEmpty(mCodeEdt.get(3).getText().toString())) {
                    mCodeEdt.get(3).setText("");
                    mCodeEdt.get(3).setBackgroundResource(R.drawable.shapecirlce);
                } else if (!Utils.isEmpty(mCodeEdt.get(2).getText().toString())) {
                    mCodeEdt.get(2).setText("");
                    mCodeEdt.get(2).setBackgroundResource(R.drawable.shapecirlce);
                } else if (!Utils.isEmpty(mCodeEdt.get(1).getText().toString())) {
                    mCodeEdt.get(1).setText("");
                    mCodeEdt.get(1).setBackgroundResource(R.drawable.shapecirlce);
                } else if (!Utils.isEmpty(mCodeEdt.get(0).getText().toString())) {
                    mCodeEdt.get(0).setText("");
                    mCodeEdt.get(0).setBackgroundResource(R.drawable.shapecirlce);
                }
                break;
            case R.id.labelok:
                String aOTPval = GetOTPData();
                if (aOTPval.length() < 4)
                    Utils.ShowSnackbar("Please enter the OTP", mParentLayout);
                else {
                    mKProgressHUD.show();
                    mConnexionViewModel.OTPProcess(new OTPRequest("2", getArguments().getString("CustomerSK"), aOTPval, getArguments().getString("Mobile")));
                }
                break;
            case R.id.labelone:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "1");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "1");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "1");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "1");
                break;
            case R.id.labeltwo:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "2");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "2");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "2");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "2");
                break;
            case R.id.labelthree:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "3");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "3");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "3");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "3");
                break;
            case R.id.labelfour:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "4");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "4");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "4");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "4");
                break;
            case R.id.labelfive:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "5");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "5");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "5");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "5");
                break;
            case R.id.labelsix:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "6");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "6");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "6");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "6");
                break;
            case R.id.labelseven:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "7");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "7");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "7");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "7");
                break;
            case R.id.labeleight:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "8");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "8");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "8");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "8");
                break;
            case R.id.labelnine:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "9");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "9");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "9");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "9");
                break;
            case R.id.labelzero:
                if (CheckEditTextEmpty() == 1)
                    setCodeEdt(mCodeEdt.get(0), "0");
                else if (CheckEditTextEmpty() == 2)
                    setCodeEdt(mCodeEdt.get(1), "0");
                else if (CheckEditTextEmpty() == 3)
                    setCodeEdt(mCodeEdt.get(2), "0");
                else if (CheckEditTextEmpty() == 4)
                    setCodeEdt(mCodeEdt.get(3), "0");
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

    private int CheckEditTextEmpty() {
        if (Utils.isEmpty(mCodeEdt.get(0).getText().toString())) {
            return 1;
        } else if (Utils.isEmpty(mCodeEdt.get(1).getText().toString())) {
            return 2;
        } else if (Utils.isEmpty(mCodeEdt.get(2).getText().toString())) {
            return 3;
        } else if (Utils.isEmpty(mCodeEdt.get(3).getText().toString())) {
            return 4;
        }
        return 0;
    }

    private void setCodeEdt(AppCompatEditText aEdittext, String aValue) {
        aEdittext.setText(aValue);
        aEdittext.setBackgroundResource(R.drawable.shapecirlcered);
        aEdittext.setTextColor(Color.WHITE);
    }
}
