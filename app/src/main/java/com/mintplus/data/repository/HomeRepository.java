package com.mintplus.data.repository;

import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.AllCategoryResponse;
import com.mintplus.data.network.response.AllProductsResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.ProductsListResponse;
import com.mintplus.data.network.response.ServerMsg;
import com.mintplus.data.network.service.MintApi;

import javax.inject.Inject;

import io.reactivex.rxjava3.android.schedulers.AndroidSchedulers;
import io.reactivex.rxjava3.core.Observable;
import io.reactivex.rxjava3.schedulers.Schedulers;

public class HomeRepository {

    private final MintApi mMintApi;

    @Inject
    public HomeRepository(MintApi aMintApi) {
        this.mMintApi = aMintApi;
    }


    public Observable<AllCategoryResponse> getAllCategoryList(CommonRequest aRequest) {
        return Observable.create(emitter -> mMintApi.GetAllCategoryList(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AllCategoryResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<AllProductsResponse> getTopSellingProductsList(CommonRequest aRequest) {
        return Observable.create(emitter -> mMintApi.GetTopSellingProducts(aRequest).subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new AllProductsResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<ProductsListResponse> getListofproducts() {
        return Observable.create(emitter -> mMintApi.GetListOfProducts().subscribeOn(Schedulers.io())
                .observeOn(AndroidSchedulers.mainThread())
                .subscribe(cardsResponse -> {
                    if (cardsResponse != null) {
                        emitter.onNext(cardsResponse);
                    }
                }, throwable -> {
                    emitter.onNext(new ProductsListResponse(new ServerMsg(throwable.getMessage(), "Error")));
                }));
    }

    public Observable<LoginResponse> getOffersListCode(CommonRequest aRequest) {
        return Observable.create(emitter -> mMintApi.CheckCouponOffers(aRequest).subscribeOn(Schedulers.io())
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
