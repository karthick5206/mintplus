package com.mintplus.data.viewmodel;

import androidx.lifecycle.MutableLiveData;
import androidx.lifecycle.ViewModel;

import com.mintplus.data.network.request.CommonRequest;
import com.mintplus.data.network.response.AllCategoryResponse;
import com.mintplus.data.network.response.AllProductsResponse;
import com.mintplus.data.network.response.LoginResponse;
import com.mintplus.data.network.response.ProductsListResponse;
import com.mintplus.data.repository.HomeRepository;

import javax.inject.Inject;

import dagger.hilt.android.lifecycle.HiltViewModel;

@HiltViewModel
public class HomeViewModel extends ViewModel {

    private final HomeRepository mHomeRepository;

    public MutableLiveData<AllCategoryResponse> mAllCategoryLiveData = new MutableLiveData<>();
    public MutableLiveData<AllProductsResponse> mAllProductsLiveData = new MutableLiveData<>();
    public MutableLiveData<ProductsListResponse> mProductsLiveData = new MutableLiveData<>();
    public MutableLiveData<LoginResponse> mCouponsLiveData = new MutableLiveData<>();

    @Inject
    public HomeViewModel(HomeRepository aHomeRepository) {
        this.mHomeRepository = aHomeRepository;
    }

    public void getAllCategory(CommonRequest aRequest) {
        mHomeRepository.getAllCategoryList(aRequest).subscribe(resLoginReturn -> mAllCategoryLiveData.postValue(resLoginReturn));
    }

    public void getTopSellingProducts(CommonRequest aRequest) {
        mHomeRepository.getTopSellingProductsList(aRequest).subscribe(resLoginReturn -> mAllProductsLiveData.postValue(resLoginReturn));
    }

    public void getAllProductDetails() {
        mHomeRepository.getListofproducts().subscribe(resLoginReturn -> mProductsLiveData.postValue(resLoginReturn));
    }

    public void getCouponsList(CommonRequest aRequest) {
        mHomeRepository.getOffersListCode(aRequest).subscribe(resLoginReturn -> mCouponsLiveData.postValue(resLoginReturn));
    }
}
