package com.mintplus.data.viewmodel;

import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.request.LoginRequest;
import com.mintplus.data.network.request.OTPRequest;
import com.mintplus.data.network.request.SignupRequest;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OTPResponse;
import com.mintplus.data.network.response.SignupResponse;
import com.mintplus.data.preference.IPreferenceManager;
import com.mintplus.data.repository.ConnexionRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

@HiltViewModel
public class ConnexionViewModel extends ViewModel {

    private final ConnexionRepository mConnexionRepository;

    public MutableLiveData<LoginResponse> LoginreturnLiveData = new MutableLiveData<>();
    public MutableLiveData<LoginResponse> AppVersionLiveData = new MutableLiveData<>();
    public MutableLiveData<LoginResponse> ReferralLiveData = new MutableLiveData<>();
    public MutableLiveData<SignupResponse> RegistrationLiveData = new MutableLiveData<>();
    public MutableLiveData<OTPResponse> OTPProcessLiveData = new MutableLiveData<>();


    @Inject
    public ConnexionViewModel(ConnexionRepository aConnexionRepository) {
        this.mConnexionRepository = aConnexionRepository;
    }

    public void getLoginReturn(LoginRequest aRequest) {
        mConnexionRepository.getLoginReturn(aRequest).subscribe(resLoginReturn -> LoginreturnLiveData.postValue(resLoginReturn));
    }
    public void GetReferralPoints(CommonRequest aRequest) {
        mConnexionRepository.GetReferralPoints(aRequest).subscribe(resLoginReturn -> ReferralLiveData.postValue(resLoginReturn));
    }

    public void getSignupdetails(SignupRequest aRequest) {
        mConnexionRepository.GetUserRegistration(aRequest).subscribe(resLoginReturn -> RegistrationLiveData.postValue(resLoginReturn));
    }

    public void OTPProcess(OTPRequest aRequest) {
        mConnexionRepository.OTPVerification(aRequest).subscribe(OTPreturn -> OTPProcessLiveData.postValue(OTPreturn));
    }

    public void AppVersion(CommonRequest aRequest) {
        mConnexionRepository.GetAppVersion(aRequest).subscribe(OTPreturn -> AppVersionLiveData.postValue(OTPreturn));
    }
}