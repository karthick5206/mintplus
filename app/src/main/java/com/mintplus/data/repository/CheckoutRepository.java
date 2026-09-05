package com.mintplus.data.repository;

import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OrderDetailsResponse;
import com.mintplus.data.network.response.ServerMsg;
import com.mintplus.data.network.service.MintApi;

import javax.inject.Inject;

import io.reactivex.rxjava3.android.schedulers.AndroidSchedulers;
import io.reactivex.rxjava3.core.Observable;
import io.reactivex.rxjava3.schedulers.Schedulers;

public class CheckoutRepository {


    private final MintApi mMintApi;

    @Inject
    public CheckoutRepository(MintApi aMintApi) {
        this.mMintApi = aMintApi;
    }

    public Observable<LoginResponse> PstOrderRecords(OrderRequest aRequest) {
        return Observable.create(emitter -> mMintApi.PostOrder(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<OrderDetailsResponse> GetOrderRecords(OrderRequest aRequest) {
        return Observable.create(emitter -> mMintApi.GetOrderDetails(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new OrderDetailsResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }
}
