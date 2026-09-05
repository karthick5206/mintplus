package com.mintplus.data.repository;

import com.mintplus.data.network.request.AddressRequest;
import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.request.OrderRequest;
import com.mintplus.data.network.response.AccountMenuResponse;
import com.mintplus.data.network.response.AddressResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.OrdersResponse;
import com.mintplus.data.network.response.ServerMsg;
import com.mintplus.data.network.service.MintApi;

import javax.inject.Inject;

import io.reactivex.rxjava3.android.schedulers.AndroidSchedulers;
import io.reactivex.rxjava3.core.Observable;
import io.reactivex.rxjava3.schedulers.Schedulers;

public class AccountRepository {


    private final MintApi mMintApi;

    @Inject
    public AccountRepository(MintApi aMintApi) {
        this.mMintApi = aMintApi;
    }

    public Observable<AccountMenuResponse> getAccountmenus() {
        return Observable.create(emitter -> mMintApi.GetAllAccountMenus().subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AccountMenuResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<AddressResponse> PostManageAddress(AddressRequest aAddressRequest) {
        return Observable.create(emitter -> mMintApi.ManageShippingAddress(aAddressRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AddressResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }
    public Observable<AddressResponse> PostDeleteAddress(AddressRequest aAddressRequest) {
        return Observable.create(emitter -> mMintApi.DeleteShippingAddress(aAddressRequest.CustomerSK,aAddressRequest.AddressSK).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AddressResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<AddressResponse> PostGetAllAddress(AddressRequest aAddressRequest) {
        return Observable.create(emitter -> mMintApi.GetShippingAddress(aAddressRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AddressResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }


    public Observable<OrdersResponse> PostGetAllOrders(AddressRequest aOrderRequest) {
        return Observable.create(emitter -> mMintApi.GetAllOrders(aOrderRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new OrdersResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<LoginResponse> PostOrderStatus(OrderRequest aOrderRequest) {
        return Observable.create(emitter -> mMintApi.ChangeOrderStatus(aOrderRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }


    public Observable<LoginResponse> PostInviteReferrals(CommonRequest aOrderRequest) {
        return Observable.create(emitter -> mMintApi.InviteReferrals(aOrderRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new LoginResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }




}
