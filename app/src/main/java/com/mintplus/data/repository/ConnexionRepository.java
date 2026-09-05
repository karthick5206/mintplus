package com.mintplus.data.repository;


import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.request.LoginRequest;
import com.mintplus.data.network.request.OTPRequest;
import com.mintplus.data.network.request.SignupRequest;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OTPResponse;
import com.mintplus.data.network.response.ServerMsg;
import com.mintplus.data.network.response.SignupResponse;
import com.mintplus.data.network.service.MintApi;

import javax.inject.Inject;

import io.reactivex.rxjava3.android.schedulers.AndroidSchedulers;
import io.reactivex.rxjava3.core.Observable;
import io.reactivex.rxjava3.schedulers.Schedulers;

public class ConnexionRepository {

    private final MintApi mMintApi;

    @Inject
    public ConnexionRepository(MintApi aMintApi) {
        this.mMintApi = aMintApi;
    }

    public Observable<LoginResponse> getLoginReturn(LoginRequest aRequest) {
        return Observable.create(emitter -> mMintApi.Loginvalidation(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }


    public Observable<SignupResponse> GetUserRegistration(SignupRequest aRequest) {
        return Observable.create(emitter -> mMintApi.UserRegistration(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new SignupResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<OTPResponse> OTPVerification(OTPRequest aRequest) {
        return Observable.create(emitter -> mMintApi.OTPVerification(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(OTPResponse -> {
                    if (OTPResponse != null) {
                        emitter.onNext(OTPResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new OTPResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }
    public Observable<LoginResponse> GetReferralPoints(CommonRequest aRequest) {
        return Observable.create(emitter -> mMintApi.GetReferralPoints(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(OTPResponse -> {
                    if (OTPResponse != null) {
                        emitter.onNext(OTPResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<LoginResponse> GetAppVersion(CommonRequest aRequest) {
        return Observable.create(emitter -> mMintApi.GetAppVersions(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(OTPResponse -> {
                    if (OTPResponse != null) {
                        emitter.onNext(OTPResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }


}